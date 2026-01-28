module.exports = {
    apps: [
        {
            name: 'packaging-stock-backend',
            cwd: '/var/www/packaging-stock-manager/backend',
            script: 'npm',
            args: 'start',
            instances: 1,
            exec_mode: 'fork',
            autorestart: true,
            watch: false,
            max_memory_restart: '500M',
            env: {
                NODE_ENV: 'production',
                PORT: 8002
            },
            error_file: '/var/www/packaging-stock-manager/logs/backend-error.log',
            out_file: '/var/www/packaging-stock-manager/logs/backend-out.log',
            log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
            merge_logs: true,
            time: true
        }
    ]
};
