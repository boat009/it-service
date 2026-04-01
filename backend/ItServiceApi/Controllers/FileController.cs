using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ItServiceApi.Data;
using ItServiceApi.DTOs;
using ItServiceApi.Models;

namespace ItServiceApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class FileController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IWebHostEnvironment _env;

    public FileController(AppDbContext db, IWebHostEnvironment env)
    {
        _db = db;
        _env = env;
    }

    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost("upload/{issueId}")]
    public async Task<IActionResult> Upload(int issueId, [FromForm] List<IFormFile> files)
    {
        var issue = await _db.Issues.FindAsync(issueId);
        if (issue == null) return NotFound(new { message = "Issue not found" });

        var uploadsPath = Path.Combine(_env.ContentRootPath, "Uploads", issueId.ToString());
        Directory.CreateDirectory(uploadsPath);

        var attachments = new List<AttachmentDto>();

        foreach (var file in files)
        {
            if (file.Length == 0) continue;
            if (file.Length > 10 * 1024 * 1024) // 10MB limit
                return BadRequest(new { message = $"File {file.FileName} exceeds 10MB limit" });

            var uniqueName = $"{Guid.NewGuid()}{Path.GetExtension(file.FileName)}";
            var filePath = Path.Combine(uploadsPath, uniqueName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var attachment = new IssueAttachment
            {
                IssueId = issueId,
                FileName = file.FileName,
                FilePath = Path.Combine("Uploads", issueId.ToString(), uniqueName),
                FileSize = file.Length,
                ContentType = file.ContentType,
                UploadedBy = UserId
            };
            _db.IssueAttachments.Add(attachment);
            await _db.SaveChangesAsync();

            var user = await _db.Users.FindAsync(UserId);
            attachments.Add(new AttachmentDto
            {
                Id = attachment.Id,
                FileName = attachment.FileName,
                ContentType = attachment.ContentType,
                FileSize = attachment.FileSize,
                UploadedByName = user?.FullName ?? "",
                CreatedAt = attachment.CreatedAt
            });
        }

        return Ok(attachments);
    }

    [HttpGet("download/{attachmentId}")]
    public async Task<IActionResult> Download(int attachmentId)
    {
        var attachment = await _db.IssueAttachments.FindAsync(attachmentId);
        if (attachment == null) return NotFound();

        var filePath = Path.Combine(_env.ContentRootPath, attachment.FilePath);
        if (!System.IO.File.Exists(filePath)) return NotFound(new { message = "File not found on disk" });

        var bytes = await System.IO.File.ReadAllBytesAsync(filePath);
        return File(bytes, attachment.ContentType ?? "application/octet-stream", attachment.FileName);
    }

    [HttpGet("image/{attachmentId}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetImage(int attachmentId)
    {
        var attachment = await _db.IssueAttachments.FindAsync(attachmentId);
        if (attachment == null) return NotFound();

        var filePath = Path.Combine(_env.ContentRootPath, attachment.FilePath);
        if (!System.IO.File.Exists(filePath)) return NotFound();

        var bytes = await System.IO.File.ReadAllBytesAsync(filePath);
        return File(bytes, attachment.ContentType ?? "image/png");
    }

    [HttpDelete("{attachmentId}")]
    public async Task<IActionResult> Delete(int attachmentId)
    {
        var attachment = await _db.IssueAttachments.FindAsync(attachmentId);
        if (attachment == null) return NotFound();

        var filePath = Path.Combine(_env.ContentRootPath, attachment.FilePath);
        if (System.IO.File.Exists(filePath))
            System.IO.File.Delete(filePath);

        _db.IssueAttachments.Remove(attachment);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Deleted" });
    }
}
