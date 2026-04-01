-- IT Service Issue Tracking System
-- Database: ItServiceDb

CREATE DATABASE ItServiceDb;
GO

USE ItServiceDb;
GO

-- Users table
CREATE TABLE Users (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Username NVARCHAR(100) NOT NULL UNIQUE,
    PasswordHash NVARCHAR(500) NULL,
    FullName NVARCHAR(200) NOT NULL,
    Email NVARCHAR(200) NULL,
    Role NVARCHAR(20) NOT NULL CHECK (Role IN ('User', 'Dev', 'Lead', 'Tester', 'Admin')),
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NULL
);

-- Applications table
CREATE TABLE Applications (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Name NVARCHAR(200) NOT NULL,
    Description NVARCHAR(1000) NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NULL
);

-- Issues table
CREATE TABLE Issues (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    Title NVARCHAR(500) NOT NULL,
    Description NVARCHAR(MAX) NULL,
    ApplicationId INT NOT NULL,
    Priority NVARCHAR(20) NOT NULL CHECK (Priority IN ('Critical', 'High', 'Medium', 'Low')),
    Status NVARCHAR(20) NOT NULL DEFAULT 'Open' CHECK (Status IN ('Open', 'Assigned', 'InProgress', 'Resolved', 'Testing', 'Review', 'UserTesting', 'Closed', 'Reopened')),
    ReportedBy INT NOT NULL,
    AssignedTo INT NULL,
    TestedBy INT NULL,
    SlaDeadline DATETIME2 NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NULL,
    ResolvedAt DATETIME2 NULL,
    ClosedAt DATETIME2 NULL,
    CONSTRAINT FK_Issues_Application FOREIGN KEY (ApplicationId) REFERENCES Applications(Id),
    CONSTRAINT FK_Issues_ReportedBy FOREIGN KEY (ReportedBy) REFERENCES Users(Id),
    CONSTRAINT FK_Issues_AssignedTo FOREIGN KEY (AssignedTo) REFERENCES Users(Id),
    CONSTRAINT FK_Issues_TestedBy FOREIGN KEY (TestedBy) REFERENCES Users(Id)
);

-- Issue Attachments table
CREATE TABLE IssueAttachments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    IssueId INT NOT NULL,
    FileName NVARCHAR(500) NOT NULL,
    FilePath NVARCHAR(1000) NOT NULL,
    FileSize BIGINT NULL,
    ContentType NVARCHAR(100) NULL,
    UploadedBy INT NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Attachments_Issue FOREIGN KEY (IssueId) REFERENCES Issues(Id) ON DELETE CASCADE,
    CONSTRAINT FK_Attachments_User FOREIGN KEY (UploadedBy) REFERENCES Users(Id)
);

-- Issue Comments table
CREATE TABLE IssueComments (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    IssueId INT NOT NULL,
    UserId INT NOT NULL,
    Comment NVARCHAR(MAX) NOT NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_Comments_Issue FOREIGN KEY (IssueId) REFERENCES Issues(Id) ON DELETE CASCADE,
    CONSTRAINT FK_Comments_User FOREIGN KEY (UserId) REFERENCES Users(Id)
);

-- Issue History table
CREATE TABLE IssueHistory (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    IssueId INT NOT NULL,
    UserId INT NOT NULL,
    OldStatus NVARCHAR(20) NULL,
    NewStatus NVARCHAR(20) NOT NULL,
    Comment NVARCHAR(1000) NULL,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    CONSTRAINT FK_History_Issue FOREIGN KEY (IssueId) REFERENCES Issues(Id) ON DELETE CASCADE,
    CONSTRAINT FK_History_User FOREIGN KEY (UserId) REFERENCES Users(Id)
);

-- SLA Configuration table (App x Priority matrix)
CREATE TABLE SlaConfigs (
    Id INT IDENTITY(1,1) PRIMARY KEY,
    ApplicationId INT NOT NULL,
    Priority NVARCHAR(20) NOT NULL CHECK (Priority IN ('Critical', 'High', 'Medium', 'Low')),
    ResponseHours INT NOT NULL,
    ResolutionHours INT NOT NULL,
    IsActive BIT NOT NULL DEFAULT 1,
    CreatedAt DATETIME2 NOT NULL DEFAULT GETDATE(),
    UpdatedAt DATETIME2 NULL,
    CONSTRAINT FK_Sla_Application FOREIGN KEY (ApplicationId) REFERENCES Applications(Id),
    CONSTRAINT UQ_Sla_App_Priority UNIQUE (ApplicationId, Priority)
);

-- Indexes
CREATE INDEX IX_Issues_ApplicationId ON Issues(ApplicationId);
CREATE INDEX IX_Issues_Status ON Issues(Status);
CREATE INDEX IX_Issues_AssignedTo ON Issues(AssignedTo);
CREATE INDEX IX_Issues_ReportedBy ON Issues(ReportedBy);
CREATE INDEX IX_Issues_Priority ON Issues(Priority);
CREATE INDEX IX_Issues_SlaDeadline ON Issues(SlaDeadline);
CREATE INDEX IX_IssueAttachments_IssueId ON IssueAttachments(IssueId);
CREATE INDEX IX_IssueComments_IssueId ON IssueComments(IssueId);
CREATE INDEX IX_IssueHistory_IssueId ON IssueHistory(IssueId);

-- Seed default admin user (password: Admin@123)
INSERT INTO Users (Username, PasswordHash, FullName, Email, Role)
VALUES ('admin', 'AQAAAAIAAYagAAAAEH0jIA==', 'System Administrator', 'admin@company.com', 'Admin');
GO
