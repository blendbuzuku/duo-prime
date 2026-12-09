using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DuoPrime.Api.Data.Migrations
{
    /// <inheritdoc />
    public partial class AddVideoFile : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "VideoFileUrl",
                table: "Properties",
                type: "text",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "VideoFileUrl",
                table: "Properties");
        }
    }
}
