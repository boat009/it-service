using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ItServiceApi.Models;

public class Issue
{
    public int Id { get; set; }

    [Required, MaxLength(500)]
    public string Title { get; set; } = string.Empty;

    public string? Description { get; set; }

    public int ApplicationId { get; set; }

    [ForeignKey(nameof(ApplicationId))]
    public Application? Application { get; set; }

    [Required, MaxLength(20)]
    public string Priority { get; set; } = IssuePriority.Medium;

    [Required, MaxLength(20)]
    public string Status { get; set; } = IssueStatus.Open;

    public int ReportedBy { get; set; }

    [ForeignKey(nameof(ReportedBy))]
    public User? Reporter { get; set; }

    public int? AssignedTo { get; set; }

    [ForeignKey(nameof(AssignedTo))]
    public User? Assignee { get; set; }

    public int? TestedBy { get; set; }

    [ForeignKey(nameof(TestedBy))]
    public User? Tester { get; set; }

    public DateTime? SlaDeadline { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }

    public List<IssueAttachment> Attachments { get; set; } = new();
    public List<IssueComment> Comments { get; set; } = new();
    public List<IssueHistory> History { get; set; } = new();
}

public static class IssueStatus
{
    public const string Open = "Open";
    public const string Assigned = "Assigned";
    public const string InProgress = "InProgress";
    public const string Resolved = "Resolved";
    public const string Testing = "Testing";
    public const string Review = "Review";
    public const string UserTesting = "UserTesting";
    public const string Closed = "Closed";
    public const string Reopened = "Reopened";
}

public static class IssuePriority
{
    public const string Critical = "Critical";
    public const string High = "High";
    public const string Medium = "Medium";
    public const string Low = "Low";

    public static readonly string[] All = { Critical, High, Medium, Low };
}
