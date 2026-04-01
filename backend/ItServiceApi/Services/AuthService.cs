using System.IdentityModel.Tokens.Jwt;
using System.Net.Http.Headers;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ItServiceApi.Data;
using ItServiceApi.DTOs;
using ItServiceApi.Models;

namespace ItServiceApi.Services;

public class AuthService
{
    private readonly AppDbContext _db;
    private readonly IConfiguration _config;
    private readonly IHttpClientFactory _httpClientFactory;

    public AuthService(AppDbContext db, IConfiguration config, IHttpClientFactory httpClientFactory)
    {
        _db = db;
        _config = config;
        _httpClientFactory = httpClientFactory;
    }

    public async Task<LoginResponse?> LoginAsync(LoginRequest request)
    {
        var authMode = _config["AuthMode"] ?? "local";

        if (authMode.Equals("external", StringComparison.OrdinalIgnoreCase))
        {
            return await ExternalLoginAsync(request);
        }

        return await LocalLoginAsync(request);
    }

    private async Task<LoginResponse?> LocalLoginAsync(LoginRequest request)
    {
        var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == request.Username && u.IsActive);
        if (user == null || string.IsNullOrEmpty(user.PasswordHash))
            return null;

        if (!BCrypt.Net.BCrypt.Verify(request.Password, user.PasswordHash))
            return null;

        return new LoginResponse
        {
            Token = GenerateJwtToken(user),
            User = MapToDto(user)
        };
    }

    private async Task<LoginResponse?> ExternalLoginAsync(LoginRequest request)
    {
        var client = _httpClientFactory.CreateClient();
        var externalUrl = _config["ExternalAuthUrl"] ?? "https://api.tsrplc.com:4003/login";

        var content = new StringContent(
            JsonSerializer.Serialize(new { username = request.Username, password = request.Password }),
            Encoding.UTF8,
            "application/json"
        );

        try
        {
            var response = await client.PostAsync(externalUrl, content);
            if (!response.IsSuccessStatusCode)
                return null;

            // Find or create user in local DB
            var user = await _db.Users.FirstOrDefaultAsync(u => u.Username == request.Username);
            if (user == null)
            {
                user = new User
                {
                    Username = request.Username,
                    FullName = request.Username,
                    Role = UserRoles.User,
                    IsActive = true
                };
                _db.Users.Add(user);
                await _db.SaveChangesAsync();
            }

            if (!user.IsActive)
                return null;

            return new LoginResponse
            {
                Token = GenerateJwtToken(user),
                User = MapToDto(user)
            };
        }
        catch
        {
            return null;
        }
    }

    public string GenerateJwtToken(User user)
    {
        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(
            _config["Jwt:Key"] ?? "ItServiceDefaultSecretKey2024!@#$%^&*()"));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new Claim(ClaimTypes.Name, user.Username),
            new Claim(ClaimTypes.Role, user.Role),
            new Claim("fullName", user.FullName)
        };

        var token = new JwtSecurityToken(
            issuer: _config["Jwt:Issuer"] ?? "ItServiceApi",
            audience: _config["Jwt:Audience"] ?? "ItServiceApp",
            claims: claims,
            expires: DateTime.UtcNow.AddHours(12),
            signingCredentials: creds
        );

        return new JwtSecurityTokenHandler().WriteToken(token);
    }

    public static UserDto MapToDto(User user) => new()
    {
        Id = user.Id,
        Username = user.Username,
        FullName = user.FullName,
        Email = user.Email,
        Role = user.Role,
        IsActive = user.IsActive
    };
}
