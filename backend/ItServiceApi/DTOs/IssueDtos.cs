namespace ItServiceApi.DTOs;

public class CreateIssueRequest
{
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int ApplicationId { get; set; }
    public string Priority { get; set; } = "Medium";
}

public class UpdateIssueStatusRequest
{
    public string Status { get; set; } = string.Empty;
    public string? Comment { get; set; }
}

public class AssignIssueRequest
{
    public int AssignedTo { get; set; }
}

public class AssignTesterRequest
{
    public int TestedBy { get; set; }
}

public class IssueDto
{
    public int Id { get; set; }
    public string Title { get; set; } = string.Empty;
    public string? Description { get; set; }
    public int ApplicationId { get; set; }
    public string ApplicationName { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public int ReportedBy { get; set; }
    public string ReporterName { get; set; } = string.Empty;
    public int? AssignedTo { get; set; }
    public string? AssigneeName { get; set; }
    public int? TestedBy { get; set; }
    public string? TesterName { get; set; }
    public DateTime? SlaDeadline { get; set; }
    public string SlaStatus { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    public DateTime? UpdatedAt { get; set; }
    public DateTime? ResolvedAt { get; set; }
    public DateTime? ClosedAt { get; set; }
    public List<AttachmentDto> Attachments { get; set; } = new();
    public List<CommentDto> Comments { get; set; } = new();
    public List<HistoryDto> History { get; set; } = new();
}

public class AttachmentDto
{
    public int Id { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string? ContentType { get; set; }
    public long? FileSize { get; set; }
    public string UploadedByName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class CommentDto
{
    public int Id { get; set; }
    public string Comment { get; set; } = string.Empty;
    public int UserId { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class HistoryDto
{
    public int Id { get; set; }
    public string? OldStatus { get; set; }
    public string NewStatus { get; set; } = string.Empty;
    public string? Comment { get; set; }
    public string UserName { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class AddCommentRequest
{
    public string Comment { get; set; } = string.Empty;
}

public class IssueFilterRequest
{
    public int? ApplicationId { get; set; }
    public string? Status { get; set; }
    public string? Priority { get; set; }
    public string? Search { get; set; }
    public int Page { get; set; } = 1;
    public int PageSize { get; set; } = 20;
}

public class PagedResult<T>
{
    public List<T> Items { get; set; } = new();
    public int TotalCount { get; set; }
    public int Page { get; set; }
    public int PageSize { get; set; }
    public int TotalPages => (int)Math.Ceiling((double)TotalCount / PageSize);
}
