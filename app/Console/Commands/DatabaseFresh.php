<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class DatabaseFresh extends Command
{
    protected $signature = 'db:fresh';

    protected $description = 'Drop all tables, re-run migrations (shortcut for migrate:fresh --force)';

    public function handle(): int
    {
        if (app()->isProduction()) {
            if (! $this->confirm('You are in PRODUCTION. This will DELETE all data. Continue?')) {
                $this->info('Cancelled.');
                return 0;
            }
        }

        $this->call('migrate:fresh', ['--force' => true]);

        $this->info('Database freshened.');

        return 0;
    }
}
