using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ItServiceApi.Models;

public class SlaConfig
{
    public int Id { get; set; }

    public int ApplicationId { get; set; }

    [ForeignKey(nameof(ApplicationId))]
    public Application? Application { get; set; }

    [Required, MaxLength(20)]
    public string Priority { get; set; } = string.Empty;

    public int ResponseHours { get; set; }
    public int ResolutionHours { get; set; }

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}
