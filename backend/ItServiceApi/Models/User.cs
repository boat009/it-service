using System.ComponentModel.DataAnnotations;

namespace ItServiceApi.Models;

public class User
{
    public int Id { get; set; }

    [Required, MaxLength(100)]
    public string Username { get; set; } = string.Empty;

    [MaxLength(500)]
    public string? PasswordHash { get; set; }

    [Required, MaxLength(200)]
    public string FullName { get; set; } = string.Empty;

    [MaxLength(200)]
    public string? Email { get; set; }

    [Required, MaxLength(20)]
    public string Role { get; set; } = "User";

    public bool IsActive { get; set; } = true;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
}

public static class UserRoles
{
    public const string User = "User";
    public const string Dev = "Dev";
    public const string Lead = "Lead";
    public const string Tester = "Tester";
    public const string Admin = "Admin";

    public static readonly string[] All = { User, Dev, Lead, Tester, Admin };
}
