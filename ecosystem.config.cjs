
module.exports = {
  apps: [
    {
      name: "knetdev",
      //script: "npm",
      //args: "run dev -- --public",
      script: "./.output/server/index.mjs",
      node_args: "--env-file=.env",
      env: {
        PORT:3002
      }
    }
  ]
};
