<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class DatabaseFresh extends Command
{
    protected $signature = 'db:fresh {--force : Skip the production confirmation prompt}';

    protected $description = 'Drop all tables, re-run migrations (shortcut for migrate:fresh --force)';

    public function handle(): int
    {
        if (app()->isProduction() && ! $this->option('force')) {
            if (! $this->confirm('You are in PRODUCTION. This will DELETE all data. Continue?')) {
                $this->info('Cancelled.');
                return 0;
            }
        }

        // Temporarily allow destructive commands (blocked by AppServiceProvider in production)
        DB::prohibitDestructiveCommands(false);

        $this->call('migrate:fresh', ['--force' => true]);

        DB::prohibitDestructiveCommands(app()->isProduction());

        $this->info('Database freshened.');

        return 0;
    }
}
