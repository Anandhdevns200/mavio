using Mavio.Infrastructure;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;

public sealed class MigrationTests
{
    [Fact]
    public void MigrationsCoverTheModelAndUsePostgresSystemConcurrencyColumn()
    {
        using var db = new MavioDbContext(new DbContextOptionsBuilder<MavioDbContext>()
            .UseNpgsql("Host=localhost;Database=mavio_test").Options);
        Assert.False(db.Database.HasPendingModelChanges());
        var sql = db.GetService<IMigrator>().GenerateScript(options: MigrationsSqlGenerationOptions.Idempotent);
        Assert.Contains("uq_enquiry_submission", sql);
        Assert.Contains("CREATE TABLE \"Quotations\"", sql);
        Assert.DoesNotContain("xmin xid", sql);
    }
}
