module.exports = {
  apps: [
    {
      name: "imi-banten",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 8200",
      cwd: "/www/wwwroot/imibanten.brfx.my.id",
      interpreter: "node",
      exec_mode: "fork",
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: "600M",
      env: {
        NODE_ENV: "production",
        PORT: "8200",
        HOSTNAME: "127.0.0.1",
        PATH: "/www/server/nodejs/v24.18.0/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
      },
      error_file: "/www/wwwlogs/imibanten.next.error.log",
      out_file: "/www/wwwlogs/imibanten.next.out.log",
      time: true,
    },
  ],
};
