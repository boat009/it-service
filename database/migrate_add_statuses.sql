-- Migration: Add Review and UserTesting statuses
-- Run this on existing database to update the CHECK constraint

USE ItServiceDb;
GO

-- Drop old constraint and add new one with Review + UserTesting
ALTER TABLE Issues DROP CONSTRAINT IF EXISTS [CK__Issues__Status__*];
GO

-- Find and drop the actual constraint name
DECLARE @constraintName NVARCHAR(200);
SELECT @constraintName = dc.name
FROM sys.check_constraints dc
JOIN sys.columns c ON dc.parent_object_id = c.object_id AND dc.parent_column_id = c.column_id
WHERE c.name = 'Status' AND OBJECT_NAME(dc.parent_object_id) = 'Issues';

IF @constraintName IS NOT NULL
BEGIN
    EXEC('ALTER TABLE Issues DROP CONSTRAINT [' + @constraintName + ']');
END
GO

ALTER TABLE Issues ADD CONSTRAINT CK_Issues_Status
    CHECK (Status IN ('Open', 'Assigned', 'InProgress', 'Resolved', 'Testing', 'Review', 'UserTesting', 'Closed', 'Reopened'));
GO
