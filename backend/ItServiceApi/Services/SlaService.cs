using Microsoft.EntityFrameworkCore;
using ItServiceApi.Data;
using ItServiceApi.Models;

namespace ItServiceApi.Services;

public class SlaService
{
    private readonly AppDbContext _db;

    public SlaService(AppDbContext db)
    {
        _db = db;
    }

    public async Task<DateTime?> CalculateSlaDeadline(int applicationId, string priority)
    {
        var sla = await _db.SlaConfigs
            .FirstOrDefaultAsync(s => s.ApplicationId == applicationId
                                     && s.Priority == priority
                                     && s.IsActive);

        if (sla == null) return null;

        return DateTime.UtcNow.AddHours(sla.ResolutionHours);
    }

    public static string GetSlaStatus(DateTime? slaDeadline)
    {
        if (slaDeadline == null) return "N/A";

        var now = DateTime.UtcNow;
        var remaining = slaDeadline.Value - now;

        if (remaining.TotalHours <= 0) return "Breached";
        if (remaining.TotalHours <= 2) return "AtRisk";
        return "OnTrack";
    }
}
