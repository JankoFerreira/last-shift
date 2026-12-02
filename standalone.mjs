import fs from "node:fs";
const dir = "dist";
let html = fs.readFileSync(dir + "/index.html", "utf8");
html = html
  .replace(
    /<script type="module" crossorigin src="([^"]+)"><\/script>/,
    (_, p) =>
      '<script type="module">' +
      fs
        .readFileSync(dir + "/" + p.replace(/^\//, ""), "utf8")
        .replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link rel="stylesheet" crossorigin href="([^"]+)">/,
    (_, p) =>
      "<style>" +
      fs.readFileSync(dir + "/" + p.replace(/^\//, ""), "utf8") +
      "</style>",
  );
const license = fs.readFileSync("THIRD-PARTY-LICENSES.txt", "utf8");
fs.writeFileSync(
  dir + "/Last-Shift.html",
  html + "\n<!--\n" + license + "\n-->",
);
