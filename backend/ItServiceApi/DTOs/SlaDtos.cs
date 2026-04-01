namespace ItServiceApi.DTOs;

public class SlaConfigDto
{
    public int Id { get; set; }
    public int ApplicationId { get; set; }
    public string ApplicationName { get; set; } = string.Empty;
    public string Priority { get; set; } = string.Empty;
    public int ResponseHours { get; set; }
    public int ResolutionHours { get; set; }
    public bool IsActive { get; set; }
}

public class CreateSlaConfigRequest
{
    public int ApplicationId { get; set; }
    public string Priority { get; set; } = string.Empty;
    public int ResponseHours { get; set; }
    public int ResolutionHours { get; set; }
}

public class UpdateSlaConfigRequest
{
    public int ResponseHours { get; set; }
    public int ResolutionHours { get; set; }
    public bool? IsActive { get; set; }
}

public class ApplicationDto
{
    public int Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateApplicationRequest
{
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class UpdateApplicationRequest
{
    public string? Name { get; set; }
    public string? Description { get; set; }
    public bool? IsActive { get; set; }
}

public class DashboardDto
{
    public int TotalIssues { get; set; }
    public int OpenIssues { get; set; }
    public int InProgressIssues { get; set; }
    public int ResolvedIssues { get; set; }
    public int ClosedIssues { get; set; }
    public int SlaBreached { get; set; }
    public int SlaAtRisk { get; set; }
    public List<IssueDto> RecentIssues { get; set; } = new();
    public List<AppIssueSummary> ByApplication { get; set; } = new();
}

public class AppIssueSummary
{
    public int ApplicationId { get; set; }
    public string ApplicationName { get; set; } = string.Empty;
    public int Total { get; set; }
    public int Open { get; set; }
    public int InProgress { get; set; }
    public int Closed { get; set; }
}
