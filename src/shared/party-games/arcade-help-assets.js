// Exact approved 1920×1080 player instruction cards; bytes remain external.
export const ARCADE_HELP_ASSETS=Object.freeze({
 "cannon-clash": {
  "title": "Cannon Clash",
  "name": "arcade-help-cannon-clash-v1",
  "path": "docs/party-games/media/help/cannon-clash-v1.json",
  "bytes": 1912877,
  "sha256": "1115f0cb577f4aa5b5260d89d1490fb70927e9bb5fd44e71066f0fc4b181ae30"
 },
 "vault-cracker": {
  "title": "Vault Cracker",
  "name": "arcade-help-vault-cracker-v1",
  "path": "docs/party-games/media/help/vault-cracker-v1.json",
  "bytes": 2136282,
  "sha256": "73fc57e0b78319b1564243c79b733670736c625b0b28b6ecdaf0b6b425deaa9b"
 },
 "retro-combat": {
  "title": "Retro Combat",
  "name": "arcade-help-retro-combat-v1",
  "path": "docs/party-games/media/help/retro-combat-v1.json",
  "bytes": 3496331,
  "sha256": "010b96c8ac242ea1830ea20b60b8d1f098ca2bb5c7b4210bd56bbd8ecab94644"
 },
 "mini-golf": {
  "title": "Mini Golf",
  "name": "arcade-help-mini-golf-v1",
  "path": "docs/party-games/media/help/mini-golf-v1.json",
  "bytes": 4261396,
  "sha256": "f9df725b9d3bf416d42ab75ed2fa7e6090df1f2bdfd5d230cc759eea19e44df2"
 }
});

// The v3.16.0 cards keep the same resource names; immutable v3.15.1 remains pinned to v1.
export const ARCADE_HELP_NEXT_ASSETS = Object.freeze({
 ...ARCADE_HELP_ASSETS,
 "cannon-clash": {...ARCADE_HELP_ASSETS["cannon-clash"],path:"docs/party-games/media/help/cannon-clash-v2.json",version:"2",bytes:1192497,sha256:"1e49b37b5258bc79843e2d38637abb7eeac641465d97411f19f2625ad07bf5a8"},
 "retro-combat": {...ARCADE_HELP_ASSETS["retro-combat"],path:"docs/party-games/media/help/retro-combat-v2.json",version:"2",bytes:2944551,sha256:"c7b0fc138310551f02a4bb38d7da931aa1d420be9a87277dadc7c815909d8bf3"},
 "mini-golf": {...ARCADE_HELP_ASSETS["mini-golf"],path:"docs/party-games/media/help/mini-golf-v2.json",version:"2",bytes:4369660,sha256:"e1bc4da5588b9c12170bc65b7e1d8cb1474c385216495c8515bb4213a328b7b9"},
 "vault-cracker": {...ARCADE_HELP_ASSETS["vault-cracker"],path:"docs/party-games/media/help/vault-cracker-v2.json",version:"2",bytes:1871118,sha256:"20ce95696badf9be578e3a353a7c3186493780d3142760195a17fc42cfffce80"},
});
