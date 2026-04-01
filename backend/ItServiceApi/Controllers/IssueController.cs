using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ItServiceApi.Data;
using ItServiceApi.DTOs;
using ItServiceApi.Models;
using ItServiceApi.Services;

namespace ItServiceApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class IssueController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly SlaService _slaService;

    public IssueController(AppDbContext db, SlaService slaService)
    {
        _db = db;
        _slaService = slaService;
    }

    private int UserId => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
    private string UserRole => User.FindFirstValue(ClaimTypes.Role)!;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] IssueFilterRequest filter)
    {
        var query = _db.Issues
            .Include(i => i.Application)
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .Include(i => i.Tester)
            .AsQueryable();

        // Role-based filtering
        if (UserRole == UserRoles.User)
            query = query.Where(i => i.ReportedBy == UserId || i.Status == IssueStatus.UserTesting);
        else if (UserRole == UserRoles.Dev)
            query = query.Where(i => i.AssignedTo == UserId || i.ReportedBy == UserId);
        else if (UserRole == UserRoles.Tester)
            query = query.Where(i => i.TestedBy == UserId || i.ReportedBy == UserId);

        // Filters
        if (filter.ApplicationId.HasValue)
            query = query.Where(i => i.ApplicationId == filter.ApplicationId.Value);
        if (!string.IsNullOrEmpty(filter.Status))
            query = query.Where(i => i.Status == filter.Status);
        if (!string.IsNullOrEmpty(filter.Priority))
            query = query.Where(i => i.Priority == filter.Priority);
        if (!string.IsNullOrEmpty(filter.Search))
            query = query.Where(i => i.Title.Contains(filter.Search) || (i.Description != null && i.Description.Contains(filter.Search)));

        var totalCount = await query.CountAsync();

        var items = await query
            .OrderByDescending(i => i.CreatedAt)
            .Skip((filter.Page - 1) * filter.PageSize)
            .Take(filter.PageSize)
            .Select(i => MapToDto(i))
            .ToListAsync();

        return Ok(new PagedResult<IssueDto>
        {
            Items = items,
            TotalCount = totalCount,
            Page = filter.Page,
            PageSize = filter.PageSize
        });
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var issue = await _db.Issues
            .Include(i => i.Application)
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .Include(i => i.Tester)
            .Include(i => i.Attachments).ThenInclude(a => a.Uploader)
            .Include(i => i.Comments).ThenInclude(c => c.User)
            .Include(i => i.History).ThenInclude(h => h.User)
            .FirstOrDefaultAsync(i => i.Id == id);

        if (issue == null) return NotFound();
        return Ok(MapToDetailDto(issue));
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateIssueRequest request)
    {
        if (!IssuePriority.All.Contains(request.Priority))
            return BadRequest(new { message = "Invalid priority" });

        var slaDeadline = await _slaService.CalculateSlaDeadline(request.ApplicationId, request.Priority);

        var issue = new Issue
        {
            Title = request.Title,
            Description = request.Description,
            ApplicationId = request.ApplicationId,
            Priority = request.Priority,
            Status = IssueStatus.Open,
            ReportedBy = UserId,
            SlaDeadline = slaDeadline
        };

        _db.Issues.Add(issue);

        _db.IssueHistory.Add(new IssueHistory
        {
            Issue = issue,
            UserId = UserId,
            NewStatus = IssueStatus.Open,
            Comment = "Issue created"
        });

        await _db.SaveChangesAsync();

        var created = await _db.Issues
            .Include(i => i.Application)
            .Include(i => i.Reporter)
            .FirstAsync(i => i.Id == issue.Id);

        return Ok(MapToDto(created));
    }

    [HttpPut("{id}/assign")]
    [Authorize(Roles = "Admin,Lead")]
    public async Task<IActionResult> AssignDev(int id, [FromBody] AssignIssueRequest request)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue == null) return NotFound();

        var oldStatus = issue.Status;
        issue.AssignedTo = request.AssignedTo;
        issue.Status = IssueStatus.Assigned;
        issue.UpdatedAt = DateTime.UtcNow;

        _db.IssueHistory.Add(new IssueHistory
        {
            IssueId = id,
            UserId = UserId,
            OldStatus = oldStatus,
            NewStatus = IssueStatus.Assigned,
            Comment = "Assigned to developer"
        });

        await _db.SaveChangesAsync();
        return Ok(new { message = "Assigned" });
    }

    [HttpPut("{id}/assign-tester")]
    [Authorize(Roles = "Admin,Lead")]
    public async Task<IActionResult> AssignTester(int id, [FromBody] AssignTesterRequest request)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue == null) return NotFound();

        issue.TestedBy = request.TestedBy;
        if (issue.Status == IssueStatus.Resolved)
        {
            var oldStatus = issue.Status;
            issue.Status = IssueStatus.Testing;
            _db.IssueHistory.Add(new IssueHistory
            {
                IssueId = id,
                UserId = UserId,
                OldStatus = oldStatus,
                NewStatus = IssueStatus.Testing,
                Comment = "Assigned to tester"
            });
        }
        issue.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new { message = "Tester assigned" });
    }

    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateIssueStatusRequest request)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue == null) return NotFound();

        // Validate status transition based on role
        if (!IsValidTransition(issue.Status, request.Status, UserRole, issue))
            return BadRequest(new { message = $"Cannot transition from {issue.Status} to {request.Status} with role {UserRole}" });

        var oldStatus = issue.Status;
        issue.Status = request.Status;
        issue.UpdatedAt = DateTime.UtcNow;

        if (request.Status == IssueStatus.Resolved)
            issue.ResolvedAt = DateTime.UtcNow;
        if (request.Status == IssueStatus.Closed)
            issue.ClosedAt = DateTime.UtcNow;

        _db.IssueHistory.Add(new IssueHistory
        {
            IssueId = id,
            UserId = UserId,
            OldStatus = oldStatus,
            NewStatus = request.Status,
            Comment = request.Comment
        });

        // Auto-transition to Testing if Dev resolves and Tester is already assigned
        if (issue.Status == IssueStatus.Resolved && issue.TestedBy.HasValue)
        {
            issue.Status = IssueStatus.Testing;
            _db.IssueHistory.Add(new IssueHistory
            {
                IssueId = id,
                UserId = UserId,
                OldStatus = IssueStatus.Resolved,
                NewStatus = IssueStatus.Testing,
                Comment = "Auto-sent to Tester"
            });
        }

        await _db.SaveChangesAsync();
        return Ok(new { message = "Status updated" });
    }

    [HttpPost("{id}/comments")]
    public async Task<IActionResult> AddComment(int id, [FromBody] AddCommentRequest request)
    {
        var issue = await _db.Issues.FindAsync(id);
        if (issue == null) return NotFound();

        var comment = new IssueComment
        {
            IssueId = id,
            UserId = UserId,
            Comment = request.Comment
        };
        _db.IssueComments.Add(comment);
        await _db.SaveChangesAsync();

        var user = await _db.Users.FindAsync(UserId);
        return Ok(new CommentDto
        {
            Id = comment.Id,
            Comment = comment.Comment,
            UserId = comment.UserId,
            UserName = user?.FullName ?? "",
            CreatedAt = comment.CreatedAt
        });
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard()
    {
        var query = _db.Issues.AsQueryable();

        if (UserRole == UserRoles.User)
            query = query.Where(i => i.ReportedBy == UserId);
        else if (UserRole == UserRoles.Dev)
            query = query.Where(i => i.AssignedTo == UserId || i.ReportedBy == UserId);
        else if (UserRole == UserRoles.Tester)
            query = query.Where(i => i.TestedBy == UserId || i.ReportedBy == UserId);

        var issues = await query.ToListAsync();
        var now = DateTime.UtcNow;

        var openStatuses = new[] { IssueStatus.Open, IssueStatus.Assigned, IssueStatus.InProgress, IssueStatus.Reopened };
        var inProgressStatuses = new[] { IssueStatus.InProgress, IssueStatus.Testing, IssueStatus.Review, IssueStatus.UserTesting };

        var dashboard = new DashboardDto
        {
            TotalIssues = issues.Count,
            OpenIssues = issues.Count(i => openStatuses.Contains(i.Status)),
            InProgressIssues = issues.Count(i => inProgressStatuses.Contains(i.Status)),
            ResolvedIssues = issues.Count(i => i.Status == IssueStatus.Resolved),
            ClosedIssues = issues.Count(i => i.Status == IssueStatus.Closed),
            SlaBreached = issues.Count(i => i.SlaDeadline.HasValue && i.SlaDeadline < now && i.Status != IssueStatus.Closed),
            SlaAtRisk = issues.Count(i => i.SlaDeadline.HasValue && i.SlaDeadline > now && (i.SlaDeadline.Value - now).TotalHours <= 2 && i.Status != IssueStatus.Closed),
        };

        var recentIssues = await query
            .Include(i => i.Application)
            .Include(i => i.Reporter)
            .Include(i => i.Assignee)
            .OrderByDescending(i => i.CreatedAt)
            .Take(10)
            .ToListAsync();

        dashboard.RecentIssues = recentIssues.Select(i => MapToDto(i)).ToList();

        dashboard.ByApplication = await _db.Issues
            .Include(i => i.Application)
            .GroupBy(i => new { i.ApplicationId, i.Application!.Name })
            .Select(g => new AppIssueSummary
            {
                ApplicationId = g.Key.ApplicationId,
                ApplicationName = g.Key.Name,
                Total = g.Count(),
                Open = g.Count(i => openStatuses.Contains(i.Status)),
                InProgress = g.Count(i => i.Status == IssueStatus.InProgress),
                Closed = g.Count(i => i.Status == IssueStatus.Closed)
            })
            .ToListAsync();

        return Ok(dashboard);
    }

    private bool IsValidTransition(string currentStatus, string newStatus, string role, Issue issue)
    {
        // Admin can do anything
        if (role == UserRoles.Admin) return true;

        return (currentStatus, newStatus, role) switch
        {
            // Dev: start work, resolve (send to test)
            (IssueStatus.Assigned, IssueStatus.InProgress, UserRoles.Dev) when issue.AssignedTo == UserId => true,
            (IssueStatus.Reopened, IssueStatus.InProgress, UserRoles.Dev) when issue.AssignedTo == UserId => true,
            (IssueStatus.InProgress, IssueStatus.Resolved, UserRoles.Dev) when issue.AssignedTo == UserId => true,
            // Dev: send resolved to Testing directly
            (IssueStatus.InProgress, IssueStatus.Testing, UserRoles.Dev) when issue.AssignedTo == UserId => true,

            // Tester: start testing (when assigned but status not yet Testing)
            (IssueStatus.Open, IssueStatus.Testing, UserRoles.Tester) when issue.TestedBy == UserId => true,
            (IssueStatus.Assigned, IssueStatus.Testing, UserRoles.Tester) when issue.TestedBy == UserId => true,
            (IssueStatus.Resolved, IssueStatus.Testing, UserRoles.Tester) when issue.TestedBy == UserId => true,
            (IssueStatus.Reopened, IssueStatus.Testing, UserRoles.Tester) when issue.TestedBy == UserId => true,
            // Tester: send back to Dev (Reopened) or send to Lead (Review)
            (IssueStatus.Testing, IssueStatus.Reopened, UserRoles.Tester) when issue.TestedBy == UserId => true,
            (IssueStatus.Testing, IssueStatus.Review, UserRoles.Tester) when issue.TestedBy == UserId => true,

            // Lead: assign/reassign, send to Dev/Tester/User, review, close
            (_, IssueStatus.Assigned, UserRoles.Lead) => true,
            (_, IssueStatus.InProgress, UserRoles.Lead) => true,
            (_, IssueStatus.Testing, UserRoles.Lead) => true,
            (_, IssueStatus.Review, UserRoles.Lead) => true,
            (_, IssueStatus.UserTesting, UserRoles.Lead) => true,
            (_, IssueStatus.Reopened, UserRoles.Lead) => true,
            (_, IssueStatus.Closed, UserRoles.Lead) => true,

            // User: UAT pass → send to Lead (Review), UAT fail → send to Lead (Review)
            (IssueStatus.UserTesting, IssueStatus.Review, UserRoles.User) when issue.ReportedBy == UserId => true,

            _ => false
        };
    }

    private static IssueDto MapToDto(Issue i) => new()
    {
        Id = i.Id,
        Title = i.Title,
        Description = i.Description,
        ApplicationId = i.ApplicationId,
        ApplicationName = i.Application?.Name ?? "",
        Priority = i.Priority,
        Status = i.Status,
        ReportedBy = i.ReportedBy,
        ReporterName = i.Reporter?.FullName ?? "",
        AssignedTo = i.AssignedTo,
        AssigneeName = i.Assignee?.FullName,
        TestedBy = i.TestedBy,
        TesterName = i.Tester?.FullName,
        SlaDeadline = i.SlaDeadline,
        SlaStatus = SlaService.GetSlaStatus(i.Status == IssueStatus.Closed ? null : i.SlaDeadline),
        CreatedAt = i.CreatedAt,
        UpdatedAt = i.UpdatedAt,
        ResolvedAt = i.ResolvedAt,
        ClosedAt = i.ClosedAt
    };

    private static IssueDto MapToDetailDto(Issue i)
    {
        var dto = MapToDto(i);
        dto.Attachments = i.Attachments.Select(a => new AttachmentDto
        {
            Id = a.Id,
            FileName = a.FileName,
            ContentType = a.ContentType,
            FileSize = a.FileSize,
            UploadedByName = a.Uploader?.FullName ?? "",
            CreatedAt = a.CreatedAt
        }).ToList();
        dto.Comments = i.Comments.OrderByDescending(c => c.CreatedAt).Select(c => new CommentDto
        {
            Id = c.Id,
            Comment = c.Comment,
            UserId = c.UserId,
            UserName = c.User?.FullName ?? "",
            CreatedAt = c.CreatedAt
        }).ToList();
        dto.History = i.History.OrderByDescending(h => h.CreatedAt).Select(h => new HistoryDto
        {
            Id = h.Id,
            OldStatus = h.OldStatus,
            NewStatus = h.NewStatus,
            Comment = h.Comment,
            UserName = h.User?.FullName ?? "",
            CreatedAt = h.CreatedAt
        }).ToList();
        return dto;
    }
}
