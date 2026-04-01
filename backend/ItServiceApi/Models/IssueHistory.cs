using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ItServiceApi.Models;

public class IssueHistory
{
    public int Id { get; set; }

    public int IssueId { get; set; }

    [ForeignKey(nameof(IssueId))]
    public Issue? Issue { get; set; }

    public int UserId { get; set; }

    [ForeignKey(nameof(UserId))]
    public User? User { get; set; }

    [MaxLength(20)]
    public string? OldStatus { get; set; }

    [Required, MaxLength(20)]
    public string NewStatus { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Comment { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
