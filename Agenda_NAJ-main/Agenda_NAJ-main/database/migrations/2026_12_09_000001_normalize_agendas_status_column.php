<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('agendas') || ! Schema::hasColumn('agendas', 'Status')) {
            return;
        }

        $driver = DB::getDriverName();

        // Preserva valores existentes (0, 1, 2) sem truncar ou sobrescrever linhas.
        if (in_array($driver, ['mysql', 'mariadb'], true)) {
            DB::statement('ALTER TABLE agendas MODIFY COLUMN Status TINYINT UNSIGNED NOT NULL DEFAULT 0');
        } elseif ($driver === 'pgsql') {
            DB::statement('ALTER TABLE agendas ALTER COLUMN "Status" TYPE SMALLINT USING "Status"::integer');
            DB::statement('ALTER TABLE agendas ALTER COLUMN "Status" SET DEFAULT 0');
        }
    }

    public function down(): void
    {
        // Sem rollback destrutivo para evitar perda dos estados 0, 1 e 2.
    }
};
