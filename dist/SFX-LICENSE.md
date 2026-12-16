# PYC game audio assets

The hosted web game references the SFXMint FPS Shooter sound selections through the provider's stable MP3 URLs. SFXMint identifies this collection as CC0 / public domain, royalty-free, including commercial use without attribution.

| Game event | Audio cue | Source |
|---|---|---|
| Rifle / pistol fire | Distant Rifle Gunshot 08 | https://sfxmint.com/dl/impact-gunshot-08.mp3 |
| Automatic fire | Assault Rifle Automatic Gunfire 01 | https://sfxmint.com/dl/automatic-gunfire-01.mp3 |
| Sniper fire | Bolt Action Reload Sniper Shot 01 | https://sfxmint.com/dl/sniper-shot-01.mp3 |
| Shotgun fire | Heavy Shotgun 01 | https://sfxmint.com/dl/shotgun-01.mp3 |
| Weapon handling | Pistol Slide Gun Cocking 01 | https://sfxmint.com/dl/gun-cocking-01.mp3 |
| Reload | Quick Gun Reload Click 08 | https://sfxmint.com/dl/mechanical-reload-08.mp3 |
| Empty weapon | Gun Dry Fire 01 | https://sfxmint.com/dl/gun-dry-fire-01.mp3 |
| Bullet impact | Brick Wall Bullet Impact 01 | https://sfxmint.com/dl/bullet-impact-01.mp3 |
| Ricochet | Hard Surface Bullet Ricochet 01 | https://sfxmint.com/dl/bullet-ricochet-01.mp3 |
| Hit confirmation | Classic Hitmarker 01 | https://sfxmint.com/dl/hitmarker-01.mp3 |
| Grenade pin | Spoon Release Grenade Pin 01 | https://sfxmint.com/dl/grenade-pin-01.mp3 |
| Explosion | Short Explosion Blast 02 | https://sfxmint.com/dl/impact-explosion-02.mp3 |
| Equipment pickup | Soft Item Equip Buckle Click 02 | https://sfxmint.com/dl/mechanical-equip-02.mp3 |
| Footsteps | Running Footsteps On Concrete 20 | https://sfxmint.com/dl/footsteps-concrete-20.mp3 |
| Radio | Radio Chatter Walkie Talkie 01 | https://sfxmint.com/dl/walkie-talkie-01.mp3 |

## Runtime and limitations

Audio is streamed from the provider's CORS-enabled stable MP3 URLs; binary audio files are not vendored in this repository. The existing synthesizer remains as a fallback for core gunfire, reload and empty-weapon sounds while a remote cue is unavailable. Audio is initialized after a user gesture and follows the game's volume and mute settings.

Grenade pin and explosion cues are registered in the audio bus for use by grenade gameplay events. The current game simulation does not yet emit grenade gameplay events, so those cues will not play until grenade throwing and detonation are implemented.

## License and source

SFXMint FPS Shooter Sound Effects Pack: https://sfxmint.com/sets/fps-shooter
License stated by provider: CC0 1.0 / public domain; commercial use permitted, no attribution required.
