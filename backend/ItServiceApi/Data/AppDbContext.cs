using Microsoft.EntityFrameworkCore;
using ItServiceApi.Models;

namespace ItServiceApi.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Application> Applications => Set<Application>();
    public DbSet<Issue> Issues => Set<Issue>();
    public DbSet<IssueAttachment> IssueAttachments => Set<IssueAttachment>();
    public DbSet<IssueComment> IssueComments => Set<IssueComment>();
    public DbSet<IssueHistory> IssueHistory => Set<IssueHistory>();
    public DbSet<SlaConfig> SlaConfigs => Set<SlaConfig>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>(e =>
        {
            e.HasIndex(u => u.Username).IsUnique();
        });

        modelBuilder.Entity<Issue>(e =>
        {
            e.HasOne(i => i.Reporter).WithMany().HasForeignKey(i => i.ReportedBy).OnDelete(DeleteBehavior.NoAction);
            e.HasOne(i => i.Assignee).WithMany().HasForeignKey(i => i.AssignedTo).OnDelete(DeleteBehavior.NoAction);
            e.HasOne(i => i.Tester).WithMany().HasForeignKey(i => i.TestedBy).OnDelete(DeleteBehavior.NoAction);
            e.HasIndex(i => i.Status);
            e.HasIndex(i => i.Priority);
            e.HasIndex(i => i.ApplicationId);
        });

        modelBuilder.Entity<IssueAttachment>(e =>
        {
            e.HasOne(a => a.Issue).WithMany(i => i.Attachments).HasForeignKey(a => a.IssueId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(a => a.Uploader).WithMany().HasForeignKey(a => a.UploadedBy).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<IssueComment>(e =>
        {
            e.HasOne(c => c.Issue).WithMany(i => i.Comments).HasForeignKey(c => c.IssueId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(c => c.User).WithMany().HasForeignKey(c => c.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<IssueHistory>(e =>
        {
            e.HasOne(h => h.Issue).WithMany(i => i.History).HasForeignKey(h => h.IssueId).OnDelete(DeleteBehavior.Cascade);
            e.HasOne(h => h.User).WithMany().HasForeignKey(h => h.UserId).OnDelete(DeleteBehavior.NoAction);
        });

        modelBuilder.Entity<SlaConfig>(e =>
        {
            e.HasIndex(s => new { s.ApplicationId, s.Priority }).IsUnique();
        });

        // Seed is done in Program.cs to avoid BCrypt hash changing on every migration
    }
}
