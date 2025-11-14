/*
  # Enable Realtime for Jobs Table

  This migration enables Realtime functionality for the jobs table so that
  the frontend can receive live updates about job progress and status changes.

  ## Changes
  
  1. Enable Realtime publication for the jobs table
     - This allows the frontend to subscribe to UPDATE events
     - Progress bar will update in real-time as scans proceed
  
  ## Security
  
  - Realtime respects existing RLS policies
  - Only authenticated users can subscribe to changes
*/

-- Enable Realtime for the jobs table
ALTER PUBLICATION supabase_realtime ADD TABLE jobs;
