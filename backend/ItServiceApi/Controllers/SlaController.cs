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
public class SlaController : ControllerBase
{
    private readonly AppDbContext _db;

    public SlaController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var slas = await _db.SlaConfigs
            .Include(s => s.Application)
            .OrderBy(s => s.Application!.Name)
            .ThenBy(s => s.Priority)
            .Select(s => new SlaConfigDto
            {
                Id = s.Id,
                ApplicationId = s.ApplicationId,
                ApplicationName = s.Application!.Name,
                Priority = s.Priority,
                ResponseHours = s.ResponseHours,
                ResolutionHours = s.ResolutionHours,
                IsActive = s.IsActive
            })
            .ToListAsync();
        return Ok(slas);
    }

    [HttpGet("by-app/{applicationId}")]
    public async Task<IActionResult> GetByApplication(int applicationId)
    {
        var slas = await _db.SlaConfigs
            .Include(s => s.Application)
            .Where(s => s.ApplicationId == applicationId)
            .Select(s => new SlaConfigDto
            {
                Id = s.Id,
                ApplicationId = s.ApplicationId,
                ApplicationName = s.Application!.Name,
                Priority = s.Priority,
                ResponseHours = s.ResponseHours,
                ResolutionHours = s.ResolutionHours,
                IsActive = s.IsActive
            })
            .ToListAsync();
        return Ok(slas);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateSlaConfigRequest request)
    {
        if (!IssuePriority.All.Contains(request.Priority))
            return BadRequest(new { message = "Invalid priority" });

        var exists = await _db.SlaConfigs.AnyAsync(s =>
            s.ApplicationId == request.ApplicationId && s.Priority == request.Priority);
        if (exists)
            return BadRequest(new { message = "SLA config already exists for this application and priority" });

        var sla = new SlaConfig
        {
            ApplicationId = request.ApplicationId,
            Priority = request.Priority,
            ResponseHours = request.ResponseHours,
            ResolutionHours = request.ResolutionHours
        };
        _db.SlaConfigs.Add(sla);
        await _db.SaveChangesAsync();

        var app = await _db.Applications.FindAsync(sla.ApplicationId);
        return Ok(new SlaConfigDto
        {
            Id = sla.Id,
            ApplicationId = sla.ApplicationId,
            ApplicationName = app?.Name ?? "",
            Priority = sla.Priority,
            ResponseHours = sla.ResponseHours,
            ResolutionHours = sla.ResolutionHours,
            IsActive = sla.IsActive
        });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateSlaConfigRequest request)
    {
        var sla = await _db.SlaConfigs.Include(s => s.Application).FirstOrDefaultAsync(s => s.Id == id);
        if (sla == null) return NotFound();

        sla.ResponseHours = request.ResponseHours;
        sla.ResolutionHours = request.ResolutionHours;
        if (request.IsActive.HasValue) sla.IsActive = request.IsActive.Value;
        sla.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new SlaConfigDto
        {
            Id = sla.Id,
            ApplicationId = sla.ApplicationId,
            ApplicationName = sla.Application?.Name ?? "",
            Priority = sla.Priority,
            ResponseHours = sla.ResponseHours,
            ResolutionHours = sla.ResolutionHours,
            IsActive = sla.IsActive
        });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(int id)
    {
        var sla = await _db.SlaConfigs.FindAsync(id);
        if (sla == null) return NotFound();

        _db.SlaConfigs.Remove(sla);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Deleted" });
    }
}
