import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const logoDir = join(root, "public", "logos");
mkdirSync(logoDir, { recursive: true });

const logos = {
  cava: "cava.com",
  chipotle: "chipotle.com",
  sweetgreen: "sweetgreen.com",
  chopt: "choptsalad.com",
  justsalad: "justsalad.com",
  naya: "eatnaya.com",
  dig: "diginn.com",
  inday: "indayallday.com",
  thisbowl: "thisbowl.com",
  pokeworks: "pokeworks.com",
  playabowls: "playabowls.com",
  qdoba: "qdoba.com",
  dostoros: "dostoros.com",
  honeygrow: "honeygrow.com",
  littlebeet: "thelittlebeet.com",
  fieldsgood: "fieldsgoodchicken.com",
  freshco: "freshandco.com",
  taim: "taimfalafel.com",
  halalguys: "thehalalguys.com",
  wholefoods: "wholefoodsmarket.com",
  bibibop: "bibibop.com",
  moonbowls: "moonbowls.com",
  bayabar: "bayabar.com",
  glaze: "glaze.com",
  joju: "jojuny.com",
  tacomahal: "tacomahalnyc.com",
  puravida: "puravidamiami.com",
  lebotaniste: "lebotaniste.us",
  hummuspita: "hummusandpita.com",
  mamouns: "mamouns.com",
  wonder: "wonder.com",
  chefkatsu: "chef-katsu-brooklyn.square.site",
  nurish: "nurishbk.com",
  silverrice: "www.silverrice.com",
  elbarrio: "elbarriobk.com",
  foodgarden: "foodgardenmarket.com",
};

for (const [key, domain] of Object.entries(logos)) {
  const url = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
  const response = await fetch(url);
  if (!response.ok) {
    console.error(`Failed ${key}: ${response.status}`);
    continue;
  }
  const bytes = new Uint8Array(await response.arrayBuffer());
  writeFileSync(join(logoDir, `${key}.png`), bytes);
  console.log(`Saved ${key}.png`);
}
