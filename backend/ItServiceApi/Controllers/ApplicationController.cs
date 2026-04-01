using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ItServiceApi.Data;
using ItServiceApi.DTOs;
using ItServiceApi.Models;

namespace ItServiceApi.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class ApplicationController : ControllerBase
{
    private readonly AppDbContext _db;

    public ApplicationController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var apps = await _db.Applications
            .OrderBy(a => a.Name)
            .Select(a => new ApplicationDto
            {
                Id = a.Id,
                Name = a.Name,
                Description = a.Description,
                IsActive = a.IsActive,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync();
        return Ok(apps);
    }

    [HttpGet("active")]
    public async Task<IActionResult> GetActive()
    {
        var apps = await _db.Applications
            .Where(a => a.IsActive)
            .OrderBy(a => a.Name)
            .Select(a => new ApplicationDto
            {
                Id = a.Id,
                Name = a.Name,
                Description = a.Description,
                IsActive = a.IsActive,
                CreatedAt = a.CreatedAt
            })
            .ToListAsync();
        return Ok(apps);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(int id)
    {
        var app = await _db.Applications.FindAsync(id);
        if (app == null) return NotFound();
        return Ok(new ApplicationDto
        {
            Id = app.Id,
            Name = app.Name,
            Description = app.Description,
            IsActive = app.IsActive,
            CreatedAt = app.CreatedAt
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateApplicationRequest request)
    {
        var app = new Application
        {
            Name = request.Name,
            Description = request.Description
        };
        _db.Applications.Add(app);
        await _db.SaveChangesAsync();
        return Ok(new ApplicationDto
        {
            Id = app.Id,
            Name = app.Name,
            Description = app.Description,
            IsActive = app.IsActive,
            CreatedAt = app.CreatedAt
        });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Update(int id, [FromBody] UpdateApplicationRequest request)
    {
        var app = await _db.Applications.FindAsync(id);
        if (app == null) return NotFound();

        if (request.Name != null) app.Name = request.Name;
        if (request.Description != null) app.Description = request.Description;
        if (request.IsActive.HasValue) app.IsActive = request.IsActive.Value;
        app.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        return Ok(new ApplicationDto
        {
            Id = app.Id,
            Name = app.Name,
            Description = app.Description,
            IsActive = app.IsActive,
            CreatedAt = app.CreatedAt
        });
    }
}
