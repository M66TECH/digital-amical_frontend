import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
    console.error("Missing Supabase credentials in .env");
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runDebug() {
    console.log("Setting up debug_logs table...");

    // Since we might not have service_role, we can try to use RPC to run arbitrary SQL if we made a function,
    // but we can't easily run DDL from the client with anon key.
    console.log("Supabase Client initialized.");
    console.log("client creer avec succes")
}

runDebug();
