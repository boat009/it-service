using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ItServiceApi.Models;

public class IssueAttachment
{
    public int Id { get; set; }

    public int IssueId { get; set; }

    [ForeignKey(nameof(IssueId))]
    public Issue? Issue { get; set; }

    [Required, MaxLength(500)]
    public string FileName { get; set; } = string.Empty;

    [Required, MaxLength(1000)]
    public string FilePath { get; set; } = string.Empty;

    public long? FileSize { get; set; }

    [MaxLength(100)]
    public string? ContentType { get; set; }

    public int UploadedBy { get; set; }

    [ForeignKey(nameof(UploadedBy))]
    public User? Uploader { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
