# Jatayu: The Sky Guardian — Mythology-Accurate Script & Technical Specification

> **Scope:** Complete Ramayana-grounded narrative script, chat-aligned character look specification, exact 3D arcade flight physics, simplified 2-input mobile controls, failure/retry rules, and Unity 6 URP + Cinemachine 3 prefab/scene architecture. *(Budget and timeline intentionally omitted.)*

---

## 1. Mythological Foundation (Valmiki Ramayana Sources)

All narrative beats, character relationships, and collectibles are anchored directly to the **Valmiki Ramayana** (*Aranya Kanda* Sargas 14, 50–51, 67–68 & *Kishkindha Kanda* Sampati episode):

* **Lineage & Identity (*Aranya Kanda* 14):** Jatayu belongs to the divine avian race descended from Maharishi Kashyapa and Tamra. He is the younger son of **Aruna** (Surya’s charioteer) and **Shyeni**, and the nephew of **Garuda**.
* **Youth & Sampati’s Sacrifice (*Kishkindha Kanda*):** In their youth, Jatayu and his elder brother **Sampati** raced skyward toward **Surya** (the Sun) to test their flight. When the midday solar heat threatened to incinerate Jatayu, Sampati soared above him and spread his own wings as a shield. Sampati’s wings burned off, and he fell onto the **Vindhya Mountains**, spending ages wingless until aiding Hanuman’s southern search party.
* **Bond with Ayodhya:** Jatayu was a lifelong friend and ally of **King Dasharatha** (*"Vatsa mam viddhi vayasyam pituratmanah"* — *"Know me, dear child, as your father's friend"*).
* **Guardian of Janasthana / Panchavati:** Aged (~60,000 years old in epic tradition), Jatayu dwelt in **Dandakaranya** near **Panchavati**, watching over Shri Ram, Mata Sita, and Lakshmana as a protective elder.
* **The Battle with Ravana (*Aranya Kanda* 50–51):** Hearing Mata Sita’s cries as Ravana fled south in his golden aerial chariot, Jatayu first appealed to *dharma*, then attacked with beak, talons, and wings. Valmiki specifically records Jatayu:
  1. **Shattering Ravana’s gem-studded bow** and arrows,
  2. **Slaying the divine mules/steeds** and **beheading the charioteer (*sarathi*)**,
  3. **Smashing the golden chariot** and knocking down **Ravana’s royal white umbrella**,
  4. Forcing Ravana into close aerial combat until Ravana drew his sword (*asi*) and **severed Jatayu’s wings, flanks, and talons**.
* **Last Words & Moksha (*Aranya Kanda* 67–68):** Shri Ram and Lakshmana found Jatayu amidst the chariot wreckage. With his dying breath, Jatayu revealed that Ravana had abducted Mata Sita and flown **South**. Shri Ram wept as for his own father, personally performed Jatayu’s **antyeshti** (funeral rites), and granted him supreme **Moksha**.

---

## 2. Character Look & Visual Progression (Chat-Aligned)

**Art Direction:** Original stylized 3D (copyright-safe — inspired by epic cinema’s rugged, grounded avian warrior aesthetic without copying any film’s exact 3D model, silhouette, or armor patterns). Opaque stylized feather geometry (no alpha-tested feather cards, preventing mobile GPU overdraw).

**Single Base Avian Rig — 4 Visual Progression States:**

| State | Chapters | Scale | Feather & Armor Look | Signature Trail / VFX |
| :--- | :--- | :--- | :--- | :--- |
| **1. Young Fledgling** | Ch 1 | `0.75x` | Warm golden-brown plumage, shorter tail fan, bright alert amber eyes, zero armor. | Soft pale wind-ribbon tips. |
| **2. Prime Youth** | Ch 2 | `0.88x` | Sleek bronze-chestnut primary feathers, sharper wing silhouette built for high-altitude climb. | Orange-gold heat shimmer rim-light. |
| **3. Adult Guardian** | Ch 3 | `1.00x` | Deep umber-bronze plumage, antique bronze/gold wing cuffs & leather chest strap, battle crest. | Crisp emerald-gold wind gust arcs. |
| **4. Elder Sky Guardian** | Ch 4–5 | `1.05x` | **Weathered white-tipped primary feathers**, visible battle scars across beak/chest straps, cracked antique gold bracers. | **Glowing solar-amber wind & fire trail** during *Sun Dive* and *Talon Strike*. |

**Core Ability Kit (from Chat Concept):**
1. **Sky Dash / Glide** — High-momentum soaring and wind-draft catching.
2. **Sun Dive** — Wing-tucked high-speed plunge converting altitude into kinetic burst.
3. **Wing Gust** — Wide-wing AoE shockwave deflecting arrows, dark bolts, and clearing aerial threats.
4. **Talon Strike** — Locked aerial dash-claw impact to shatter shields, chariots, and rakshasa scouts.

---

## 3. Engaging Mythology-Accurate Story & Playable Script

> **Localization Note:** Write UI & subtitles in **English + Devanagari Hindi** (toggleable) for full pan-India & global reach. Below dialogues include authentic Hindi/Hinglish voice lines with English meaning.

### Chapter 1: Aruna-Putra — Wings of Youth (*Pankhon Ki Udaan*)
* **Lore Context:** Childhood flight above the natural rock arches, waterfalls, and mountain peaks near Aruna’s solar horizon.
* **Playable Goal:** Learn soaring, diving, and thermal riding by following **Sampati** through 5 wind currents and landing cleanly at the high cliff eyrie.
* **Hidden Katha Scrolls (3):**
  1. *Lineage of Aruna:* Jatayu and Sampati are sons of Aruna, charioteer of the Sun, and nephews of Garuda.
  2. *The Winged Race:* Before the curse of pride, both brothers were unmatched across the skies of Bharatavarsha.
  3. *Gift of the Thermals:* Mountain updrafts were taught to young sky-birds by Vayu’s currents.
* **Playable Script:**
  * **Beat 1 (Intro — Cliff Launch):** Camera sweeps across mist-filled canyon waterfalls. Young Jatayu hops impatiently on a sandstone ledge; elder brother **Sampati** swoops overhead.
    * **Sampati:** *"Chhote! Hawa se ladna nahi, uske saath behna seekh!"* ("Little one! Don't fight the wind — learn to flow with it!")
    * **Jatayu:** *"Bhaiya, rukna mat! Aaj main tumhare pankhon se aage niklunga!"* ("Brother, don't wait up! Today I'll fly past your wings!")
  * **Beat 2 (Ring 2–3 — Dive & Soar Tutorial):** Sampati drops into a gorge and shoots back up a golden thermal column.
    * **Sampati:** *"Pankh samet... neeche dive kar, aur garm hawa mein phir se khol de!"* ("Tuck your wings... dive down, and spread them again inside the warm updraft!")
  * **Beat 3 (Peak Landing — Cliffhanger):** Both perch on the highest spire staring straight into the rising midday sun.
    * **Jatayu:** *"Bhaiya... jab hamare pita Aruna Surya ka rath chalate hain, to kya hum khud Surya tak nahi pahunch sakte?"* ("Brother... when our father Aruna drives Surya's chariot, can't we reach the Sun ourselves?")
    * **Sampati (Smiling):** *"Kal subah dekhenge, kiske pankh Surya ko chhoo sakte hain."* ("Tomorrow morning we'll see whose wings can touch the Sun.")

---

### Chapter 2: Surya Yatra — The Solar Race & Sampati’s Shield
* **Lore Context:** Valmiki Ramayana *Kishkindha Kanda* — the fateful race toward Surya ending over the **Vindhya Mountains**.
* **Playable Goal:** Vertical/diagonal high-altitude climb through 3 atmospheric layers while managing the **Heat Gauge** via clouds, wind pockets, and *Sun Dive* cooling bursts.
* **Hidden Katha Scrolls (3):**
  1. *The Midday Glare:* Surya’s heat at zenith intensifies beyond mortal endurance.
  2. *Brother’s Promise:* Sampati’s sacrifice saved Jatayu’s life at the cost of his own flight.
  3. *Fall on Vindhyachal:* Wingless Sampati fell onto the Vindhya peaks, where centuries later he would guide Hanuman toward Lanka.
* **Playable Script:**
  * **Beat 1 (Ascent — Racing Above the Clouds):** Fast flute + mridangam pulse. Both brothers spiral up through golden cloud banks.
    * **Jatayu:** *"Dekho bhaiya! Badal neeche reh gaye!"* ("Look brother! The clouds are far below us!")
    * **Sampati:** *"Sambhal ke Jatayu! Surya ab seedhe sar par hain — garmi badh rahi hai!"* ("Careful Jatayu! The Sun is directly overhead now — the heat is rising!")
  * **Beat 2 (Mid-Climb — Solar Flares):** Heat Gauge enters amber zone. Player must weave between solar flare plumes and hit cool mist rings.
  * **Beat 3 (Climax Cutscene — Interactive Shield Beat):** Jatayu’s Heat Gauge hits 100%; his wings catch smoke and player input slows. A single **Hold to Brace / Soar** prompt triggers: **Sampati plunges from above, locking his huge wings directly over Jatayu as a living shield.**
    * **Sampati (Roaring through flames):** *"Neeche mud ja, Jatayu! Main hoon na!"* ("Turn downward, Jatayu! I've got you!")
    * Sampati’s wings ignite in golden ash; he spirals down toward the rugged **Vindhya** cliffs below while Jatayu glides down weeping.
    * **Narrator Overlay:** *"Ek bhai ke balidaan ne Jatayu ko bacha liya... aur usi din Jatayu ne pratigya li ki yeh pankh ab keval raksha ke liye udenge."* ("A brother's sacrifice saved Jatayu... and that day he vowed his wings would forever exist only to protect.")

---

### Chapter 3: Dandakaranya — Guardian of Panchavati
* **Lore Context:** Valmiki Ramayana *Aranya Kanda* Sarga 14 — Jatayu, old friend of King Dasharatha, watches over Shri Ram, Mata Sita, and Lakshmana in Janasthana/Panchavati.
* **Playable Goal:** Aerial patrol over the Godavari river & Panchavati groves: intercept Maricha-era Rakshasa scouts harassing rishi ashrams using **Wing Gust** (deflect arrows) and **Talon Strike** (break scout banners/patrols), then meet Shri Ram at the ashram.
* **Hidden Katha Scrolls (3):**
  1. *Dasharatha’s Friend:* Jatayu greeted Shri Ram as his fallen friend Dasharatha’s own son.
  2. *Panchavati on the Godavari:* The serene grove where Shri Ram entrusted Mata Sita’s safety to Jatayu whenever the brothers hunted or patrolled.
  3. *The Golden Illusion:* Maricha’s golden deer lure drew Shri Ram and Lakshmana far from the kutir.
* **Playable Script:**
  * **Beat 1 (Ashram Greeting — Establishing Bond):** Adult Armored Jatayu lands near the peaceful ashram.
    * **Jatayu:** *"Putra Ram, main tumhare pita Maharaj Dasharath ka mitra hoon. Jab tak main is aakash mein hoon, Panchavati mein koi bhay nahi."* ("Son Ram, I am your father King Dasharatha's friend. As long as I am in these skies, there is no fear in Panchavati.")
  * **Beat 2 (Aerial Patrol — Combat Intro):** Smoke rises from distant riverside huts where Khara/Dushana’s surviving rakshasa scouts shoot fire arrows toward the forest.
    * **Jatayu:** *"Mere rehte tapovan par ek teer bhi nahi girega!"* ("While I live, not a single arrow shall fall on this sacred grove!")
    * Player unlocks **Wing Gust** (tap to deflect arrow volleys) and **Talon Strike** (release charged dive onto marked scouts).
  * **Beat 3 (Omen — The Golden Deer):** Returning toward Panchavati at dusk, Jatayu spots a shimmering golden deer sprinting deep into the woods, followed by Shri Ram’s distant bow-glint—then dark storm clouds gather over the kutir.

---

### Chapter 4: Pushpak Akash-Yuddha — The Climax Duel Against Ravana
* **Lore Context:** Valmiki Ramayana *Aranya Kanda* Sargas 50–51 — The exact multi-stage aerial battle between aged Elder Jatayu and Ravana.
* **Playable Goal (Explicitly Framed Victory-Before-Sacrifice):** *"Ruk ja Ravan! Break Ravana’s war machine and buy Mata Sita time!"* — Every phase has a clear destructible objective matching Valmiki’s text.
* **Hidden Katha Scrolls (3):**
  1. *Dharma Before Battle:* Even at 60,000 years of age, Jatayu first warned Ravana to return Sita peacefully.
  2. *Fall of the Sarathi:* Jatayu tore apart Ravana’s golden chariot, slain steeds, royal umbrella, and charioteer.
  3. *The Fatal Blade:* Unhorsed and bleeding, Ravana resorted to his sword (*Asi*) to sever Jatayu’s wings.
* **Playable Script:**
  * **Beat 1 (Intercept & Dharma Warning):** Mata Sita’s desperate cry echoes across the stormy sky: *"Ha Ram! Ha Lakshman! Rakshasraj mujhe chhod do!"* Elder Jatayu bursts through storm clouds, blocking the golden flying chariot.
    * **Jatayu:** *"Ravan! Ruk! Parayi stree ka haran veerata nahi, tera vinaash hai! Main Dasharath-mitra Jatayu tujhe aage badhne nahi dunga!"* ("Ravana! Halt! Abducting another's wife is not valor, it is your doom! I, Jatayu, friend of Dasharatha, will not let you pass!")
    * **Ravana:** *"Ek vriddh pakshi Dashanan ka maarg rokega? Apna ant dekh!"* ("An aged bird will block the Ten-Headed King? Witness your end!")
  * **Phase 1 — Shatter the Bow:** Ravana rains iron arrows. Player uses **Wing Gust** to parry/deflect bolts and **Talon Strike** to snap Ravana’s pearl-and-gem bow.
  * **Phase 2 — Smash Chariot, Sarathi & Royal Umbrella:** Ravana grabs a second bow and accelerates southward. Player uses **Sun Dive** speed boosts to close distance, striking the chariot yoke, knocking down the royal white umbrella, and shattering the chariot frame.
  * **Phase 3 — The Unhorsed Titan (Heroic Sacrifice):** Chariot destroyed, Ravana leaps mid-air clutching Mata Sita. Player lands final **Talon Strikes** (earning *"Dharma Protects!"* milestone). Enraged and bleeding, Ravana draws his glowing **Asi (sword)**.
  * **Climax Cutscene:** Slow-motion flash as Ravana’s blade severs Jatayu’s wings and talons. Jatayu falls silently through the rain while Mata Sita cries out in grief as Ravana vanishes south.

---

### Chapter 5: Shri Ram Ki God Mein — The Final Word & Moksha
* **Lore Context:** Valmiki Ramayana *Aranya Kanda* Sargas 67–68 — Jatayu’s final testimony and Shri Ram’s *antyeshti* & *Moksha*.
* **Playable Goal:** Gentle, non-combat emotional finale. No fail state. Player holds/drags softly to push Jatayu’s broken body toward Shri Ram’s voice and trigger 3 golden memory echoes from Chapters 1–4.
* **Hidden Katha Scrolls (3):**
  1. *The Southern Clue:* Without Jatayu’s dying direction, Shri Ram would never have known Ravana fled South.
  2. *A Son’s Duty:* Shri Ram honored Jatayu above all kings by performing his funeral rites like a son for a father.
  3. *Vinda Muhurta:* Dying in the lap of the Supreme Lord granted Jatayu immediate Moksha.
* **Playable Script:**
  * **Beat 1 (The Search):** Sunbeams pierce quiet, shattered chariot wood on the forest floor. Shri Ram and Lakshmana rush forward.
  * **Beat 2 (Dying Testimony):** Shri Ram kneels and cradles Jatayu’s head in his lap.
    * **Jatayu (Soft, breathless):** *"Prabhu... Ravan... Maa Sita ko lekar... Dakshin disha ki or gaya hai... Mere pankh kat gaye, par mera dharm nahi..."* ("Lord... Ravana... took Mother Sita... toward the South... My wings were severed, yet my dharma remains unbroken...")
  * **Beat 3 (Shri Ram’s Grief & Moksha):** Tears fall from Shri Ram’s eyes onto Jatayu’s white-tipped feathers.
    * **Shri Ram:** *"Hey pitritulya Jatayu! Aaj tumne mere pita ki tarah mere liye praan tyaage hain. Jab tak yeh dharti rahegi, tumhara balidaan amar rahega. Main tumhe param gati — Moksha — pradaan karta hoon."* ("O father-like Jatayu! Today you gave your life for me as my own father would. As long as this earth endures, your sacrifice will be immortal. I grant you the highest liberation — Moksha.")
  * **Finale:** Golden light rises gently as Jatayu’s soul ascends beside Sampati’s memory, unlocking **Endless Sky Trial (Panchavati Patrol)** for replayability.

---

## 4. Exact Flight Physics Specification (Unity `Rigidbody` Arcade Aerodynamics)

To feel buoyant like *Sky: Children of the Light* and fast/kinetic like *AER*, **never use Unity’s built-in vacuum drag** (`rb.linearDamping = 0`). Drive all motion cleanly inside `FixedUpdate()` (`Time.fixedDeltaTime = 0.02f` / 50 Hz, with `Rigidbody.interpolation = Interpolate`).

### A. Core Force & Energy Equations

1. **Local Speed Extraction:**
   $$v_{\text{fwd}} = \max(0,\; (\mathbf{R}^{-1}\mathbf{v})_z)$$
   Where $\mathbf{v}$ is `rb.linearVelocity` and $\mathbf{R}^{-1}\mathbf{v}$ transforms velocity into Jatayu’s local frame.

2. **Lift & Auto-Glide Equilibrium:**
   $$\text{AoA}_{\text{factor}} = \text{clamp01}\!\left(0.5 \cdot (\hat{\mathbf{f}} \cdot \hat{\mathbf{v}}) + 0.5\right)$$
   $$\mathbf{F}_{\text{lift}} = \hat{\mathbf{u}} \cdot \min\!\left(L_{\max},\; k_{\text{lift}} \cdot v_{\text{fwd}}^2 \cdot \text{AoA}_{\text{factor}}\right)$$
   * **Design Rule:** At cruise speed ($v_{\text{cruise}}$) and zero pitch, vertical component of $\mathbf{F}_{\text{lift}}$ balances $m \cdot g_{\text{eff}}$ (`gravityScale = 0.65` of `-9.81` = `-6.38 m/s²`) so level gliding loses altitude very gently (`~0.4 m/s` sink rate) rather than dropping like a stone.

3. **Energy Conservation (Dive ↔ Climb Tradeoff):**
   * **Diving** ($\text{diveDot} = \hat{\mathbf{f}} \cdot (-\hat{\mathbf{y}}) > 0$):
     $$\mathbf{a}_{\text{dive}} = \hat{\mathbf{f}} \cdot \left(\text{diveDot} \cdot a_{\text{diveMax}}\right)$$
   * **Climbing** ($v_y > 0$): Bleed forward speed smoothly proportional to climb angle so players cannot infinitely climb without thermals or flaps:
     $$\Delta v_{\text{climb}} = v_y \cdot k_{\text{climbBleed}} \cdot \Delta t$$
   * **Quadratic Aerodynamic Drag** (prevents infinite terminal dive speed):
     $$\mathbf{F}_{\text{drag}} = -\hat{\mathbf{v}} \cdot \left(c_0 + c_{\text{ind}} \cdot |\text{bankAngle}|\right) \cdot \|\mathbf{v}\|^2$$

4. **Anti-Drift Velocity Alignment (Crucial for Mobile Feel):**
   Birds must fly where their beak points, not slide sideways like a spaceship:
   $$\mathbf{v}_{\text{target}} = \hat{\mathbf{f}} \cdot \text{clamp}\!\left(\|\mathbf{v}\|,\; v_{\min},\; v_{\max}\right)$$
   $$\mathbf{v}_{\text{next}} = \text{Lerp}\!\left(\mathbf{v},\; \mathbf{v}_{\text{target}},\; \text{alignRate} \cdot \text{clamp01}\!\left(\frac{v_{\text{fwd}}}{v_{\text{cruise}}}\right) \cdot \Delta t\right)$$

5. **Bank-to-Turn Coupling & Auto-Leveling:**
   * Horizontal stick input (`inputX`) rolls Jatayu up to `maxBankAngle = 52°`, and automatically generates coupled **Yaw** proportional to $\sin(\text{roll})$ (`yawFromBank = 48°/s * sin(roll)`).
   * When `inputX` is within deadzone, roll springs back toward `0°` at `autoLevelSpeed = 4.5 rad/s` so the bird naturally stabilizes.

6. **Soft Stall Floor (No Frustrating Crashes):**
   If $v_{\text{fwd}} < v_{\text{stall}}$ (`7.5 m/s`), smoothly pitch nose downward (`+18°/s`) and scale down lift until speed recovers above `10 m/s`.

7. **Thermal Updrafts & Wind Rings:**
   * **Wind Ring:** Adds instant impulse `rb.AddForce(ringForward * 14f, ForceMode.VelocityChange)` (clamped to `v_boostMax`) + refills `1` Flap charge.
   * **Thermal Column:** Continuous upward acceleration `Vector3.up * 16f` + gentle spiral centering force pulling Jatayu cleanly toward the thermal core.

### B. Numerical Tuning Parameters (`FlightTuningData.asset`)

| Parameter | Ch 1 (Young) | Ch 2 (Surya Climb) | Ch 3–4 (Adult/Elder) | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `v_min` / `v_stall` | `7.5 m/s` | `9.0 m/s` | `8.5 m/s` | Floor before gentle nose-drop recovery |
| `v_cruise` | `18.0 m/s` | `22.0 m/s` | `24.0 m/s` | Steady level glide velocity |
| `v_max` (Dive/Boost) | `34.0 m/s` | `42.0 m/s` | `46.0 m/s` | Speed cap during Sun Dive / Talon Strike |
| `gravityEffective` | `-5.8 m/s²` | `-6.4 m/s²` | `-6.8 m/s²` | Lighter than real Earth gravity for floaty epic feel |
| `diveAcceleration` | `22.0 m/s²` | `28.0 m/s²` | `30.0 m/s²` | Converts downward pitch to speed |
| `climbBleedFactor` | `1.15` | `1.35` | `1.20` | Speed lost per meter/s climbed |
| `pitchSpeed` | `65 °/s` | `75 °/s` | `80 °/s` | Clamped pitch bounds: `-65°` (dive) to `+55°` (climb) |
| `maxBankAngle` | `45°` | `50°` | `55°` | Visual + turn coupling bank limit |
| `flapImpulse` | `9.5 m/s` | `11.0 m/s` | `10.5 m/s` | Upward + forward impulse per flap (`3–4` max charges, `2.2s` recharge) |
| `velocityAlignRate` | `6.0` | `6.5` | `7.0` | Higher = crisper arcade turning, zero sideways drift |

---

## 5. Simplified 2-Input Mobile Controls Specification

Designed after *Sky: Children of the Light* and *Alto’s Odyssey* so a player can master 3D flight in **10 seconds with two thumbs**—zero multi-button clutter.

| Input | Screen Zone | Gesture | Exact Behavior |
| :--- | :--- | :--- | :--- |
| **Input 1: Dynamic Glide Pad** | **Left 55% of screen** (floating origin spawns wherever thumb lands) | **Drag** (Up/Down/Left/Right) | **Horizontal drag:** Banks & turns Jatayu (`Deadzone = 0.08`, exponential curve `sign(x) * |x|^1.6`).<br>**Vertical drag:** Pitches nose up/down (`Invert Y` toggle in Pause menu, default: drag up = climb, drag down = dive).<br>**Release:** Auto-levels wings smoothly to horizon. |
| **Input 2: Smart Action Button** | **Bottom-Right thumb zone** (large `110dp` translucent gold feather icon) | **Tap** vs. **Hold & Release** | **Tap (when clear):** **Flap / Sky Dash** (consumes 1 feather charge to burst forward/up).<br>**Tap (when arrow/bolt indicator flashes in Ch 3–4):** Triggers **Wing Gust** shockwave deflect.<br>**Hold:** Tucks wings into **Sun Dive** (accelerates downward + builds Solar Charge).<br>**Release Hold (while enemy/chariot target locked in Ch 3–4):** Launches **Talon Strike** lock-on dash! |

* **Passive Camera Handling (Zero Extra Button Needed):** The `CinemachineCamera` automatically follows behind Jatayu’s velocity vector with soft damping. Optional drag on upper-right empty space temporarily peeks left/right and auto-centers `1.0s` after release.
* **Chapter 5 Override:** During the wounded finale, Input 1 becomes a gentle forward crawl/memory pull, and Input 2 glows to trigger memory flashes—no combat inputs active.

---

## 6. Failure, Boundary & Retry Rules

1. **Zero Instant-Death Walls (Soft Wind-Wall Pushback):**
   * Flying outside the playable canyon/sky corridor triggers a translucent golden wind swirl + gentle `180°` turn-back torque (`OutOfBoundsWindZone`)—never an abrupt failure screen.
2. **Forgiving Collision Handling (Ch 1–3):**
   * **Glancing Scrape** (impact angle `< 35°` against cliff/tree): Plays feather-scatter VFX + minor speed drop (`-30%`) + soft bounce away from surface (`0 HP` loss in Ch 1 tutorial; `-10% HP` in Ch 3).
   * **Head-On Crash** (impact angle `>= 35°` at high speed): Drops `25% HP` (Ch 1 auto-recovers back into flight lane; Ch 2–3 can fail only if HP hits `0%`).
3. **Chapter-Specific Fail Rules & Checkpoints:**
   * **Chapter 1:** Cannot permanently fail (falling below floor height respawns smoothly in `0.8s` at the previous wind ring with encouraging Sampati dialogue).
   * **Chapter 2 (*Surya Yatra*):** Fails only if Heat Gauge stays at `100%` for `> 2.5s` without hitting a mist pocket/shade. **Checkpoint:** Resumes at the start of the current atmospheric layer (`Layer 1 / 2 / 3`), **not** the beginning of the level.
   * **Chapter 3 (*Panchavati*):** Fails if Jatayu’s HP reaches `0%` or an ashram shrine is destroyed. **Checkpoint:** Resumes at the current patrol wave.
   * **Chapter 4 (*Pushpak Viman Boss*):** Fails if Jatayu’s HP reaches `0%`. **Checkpoint:** Strictly saves per boss phase (`Phase 1: Bow` → `Phase 2: Chariot/Sarathi` → `Phase 3: Final Stand`).
   * **Chapter 5 (*Moksha*):** Zero fail state.
4. **Instant Retry Architecture (`< 1.2 seconds`):**
   * **Never call `SceneManager.LoadScene()` on retry.** Call `ChapterController.ResetToCheckpoint()`, which resets player transform/velocity, clears active pooled projectiles, restores checkpoint HP/Heat, and fades UI in `0.5s`.
   * **Optional Rewarded Revive:** Offered **once per run** on Ch 2 Overheat or Ch 4 Boss defeat (`Revive with 50% HP / Cooled Wings`). Declining triggers instant checkpoint retry.

---

## 7. Unity 6 URP & Cinemachine 3 Prefab / Scene Specs

### A. Scene Architecture
Use a persistent **`Boot_Core`** scene + additive **`Chapter_01`..`Chapter_05`** (or `Endless_Sky`) sub-scenes:

```text
Boot_Core.unity (Always Loaded)
├── _Systems
│   ├── GameStateManager (Chapter progression, checkpoints, save sync)
│   ├── InputRouter (New Input System touch zones + Invert Y prefs)
│   ├── PoolManager (Pre-warmed WindRings, Thermals, Arrows, FeatherVFX)
│   └── AudioManager (Adaptive layered BGM + VO cues)
├── MainCamera (Camera + CinemachineBrain [UpdateMethod: FixedUpdate])
└── UI_HUD (Canvas: DynamicGlidePad, SmartActionBtn, Heat/HP Arc, SubtitleBar)

Chapter_XX.unity (Additive)
├── _ChapterLogic (ChapterController, CheckpointTriggers, KathaScrollManager)
├── World_Terrain_LODs (Static-batched rock arches, instanced trees, skybox)
├── Lighting_And_Fog (1 Directional Sun Light, Baked Lightmaps, URP Volume)
├── Player_Spawn (Instantiates Player_Jatayu prefab with Chapter CharacterData)
└── Camera_Rig (4 CinemachineCamera presets)
```

### B. `Player_Jatayu` Prefab Hierarchy (Generic Avian Rig)
> **Critical Rigging Rule:** Do **NOT** use Unity Humanoid/Mixamo retargeting. Commission a **Generic Avian Rig** so wings, primary feathers, tail fan, and talons animate authentically across gliding, tucking, flapping, and perching.

```text
Player_Jatayu (Prefab Root)
├── [Components] Rigidbody (Mass: 1.5, Interpolate, ContinuousSpeculative),
│                CapsuleCollider (Flight body, Radius 0.45, Height 1.6),
│                AvianFlightController, JatayuAbilitySystem, HealthAndHeatHandler
├── Model_GenericRig (Animator + AgeVariantApplier [Scale + Material/Armor Swap])
│   └── Root_Pelvis
│       ├── Spine -> Chest -> Neck -> Head -> Beak_Upper / Beak_Lower
│       ├── Wing_L_Shoulder -> Wing_L_Elbow -> Wing_L_Wrist -> PrimaryFeathers_L[1..4]
│       ├── Wing_R_Shoulder -> Wing_R_Elbow -> Wing_R_Wrist -> PrimaryFeathers_R[1..4]
│       ├── Tail_Base -> Tail_Fan_L / Tail_Fan_C / Tail_Fan_R
│       └── Leg_L / Leg_R -> Talons_L / Talons_R
│           └── ArmorAttachments (BronzeCuffs, ChestStraps — toggled per AgeVariant)
├── CameraTarget (Smoothed look-ahead empty slightly in front of Chest)
├── WingTips_VFX (2x TrailRenderer for Left/Right wingtip wind & Sun Dive fire ribbons)
└── LockOnScanner (Sphere Trigger Radius 35m for Talon Strike / Wing Gust targets)
```

### C. `ScriptableObject` Data Contracts
1. **`CharacterVariantSO`:** `ageStage` (Young/Youth/Adult/Elder), `modelScale`, `featherMaterial`, `armorMeshEnabled`, `flightTuningRef`, `animatorOverrideRef`.
2. **`FlightTuningSO`:** All Section 4B float parameters (`v_min`, `v_cruise`, `v_max`, `gravityEffective`, `diveAcceleration`, `climbBleedFactor`, `pitchSpeed`, `maxBankAngle`, `flapImpulse`, `velocityAlignRate`).
3. **`ChapterConfigSO`:** `chapterId`, `characterVariantRef`, `scrollLoreEntries[3]`, `allowCombat`, `hasHeatMechanic`, `bossPhases[]`.

### D. Cinemachine 3 Dynamic Camera Presets (`CinemachineCamera`)
All presets live under `Camera_Rig` and switch seamlessly via `Priority` (`10` idle → `20` active) and `CinemachineBlendDefinition` (`EaseInOut`, `0.45s`):

| Preset Name | Cinemachine 3 Components | When Active | Key Behavior |
| :--- | :--- | :--- | :--- |
| **`CM_Chase`** | `CinemachineFollow` + `CinemachineRotationComposer` | Default soaring / Ch 1–3 | Offset `(0, 1.8, -6.5)`, Position Damping `(0.4, 0.5, 0.3)`. Dynamic FOV scales `60° → 78°` with speed. |
| **`CM_DiveWing`** | `CinemachineFollow` + subtle `CinemachineBasicMultiChannelPerlin` | Holding **Sun Dive** | Tightens closer over right shoulder/wing `(1.2, 0.9, -3.6)`, widens FOV to `84°`, subtle speed vibration. |
| **`CM_SideStory`** | `CinemachineFollow` (World Up) | Dialogue beats / Sampati shield | Side-profile framing `(7.5, 1.0, -2.5)` looking across both brothers or cliff edges. |
| **`CM_BossLockOn`** | `CinemachineTargetGroup` (Jatayu + Pushpak Viman) + `CinemachineFollow` | Ch 4 Ravana Duel | Automatically keeps both Jatayu and Ravana’s chariot framed inside the screen without manual camera fighting. |

### E. Mobile URP Performance Triangle Budgets (Target: 60 FPS Mid-Range Android)
* **Draw Calls:** `< 150–250` per frame | **SetPass Calls:** `< 80–100` per frame.
* **URP Pipeline Asset:** Forward Rendering, **Render Scale `0.85`**, MSAA `Disabled` or `2x` max, Hard Shadows only (`Shadow Distance = 35m`, `1` cascade), Post-Processing limited to Fast Bloom + Color Grading (no Depth of Field or Motion Blur).
* **Unity 6 Features:** Enable **SRP Batcher**, **GPU Instancing** (for foliage, clouds, wind rings), **GPU Resident Drawer** for static environment props, and **GPU Occlusion Culling** so canyon cliffs occlude far terrain.
* **Textures & Shaders:** ASTC `6x6` / `4x4` compressed textures (`512px–1024px` max), opaque stylized shaders on Jatayu’s feathers (zero alpha-clipping overdraw), `Camera.layerCullDistances` aggressively culling small rocks/props beyond `120m`.

---

## 8. AdMob Placement Architecture & Policy Guardrails

Designed around **Google AdMob policies** (zero accidental-click traps, no launch/exit interstitials, strict opt-in for rewarded ads) while protecting the emotional story flow and 2-input thumb zones.

### A. Exact Ad Placement Map (When & Where Each Format Fires)

| ID | Format | Exact Screen / Trigger Moment | Condition & Cooldown | Player Value / UX Rule |
| :--- | :--- | :--- | :--- | :--- |
| **R1** | **Rewarded** | **Defeat / Overheat Popup** (Ch 2, Ch 3, Ch 4 Boss, Endless Mode) | Max **1 revive per run/phase** | Explicit `"Watch Ad → Revive (50% HP / Cooled Wings)"` beside `"Retry Checkpoint"`. Never auto-plays. |
| **R2** | **Rewarded** | **Chapter / Endless Summary Screen** (Ch 1–4 & Endless) | Unlimited per completed run | `"Watch Ad → 2x Feather Shards"` next to normal `"Continue"`. Highest repeat impression spot. |
| **R3** | **Rewarded** | **Pause Menu / Chapter Replay** (when `< 3/3` Katha Scrolls found) | Once per missing scroll search | `"Watch Ad → Reveal Katha Scroll Trail (60s)"` highlights hidden lore glow. |
| **R4** | **Rewarded** | **Pre-Flight Briefing Card** (before Ch 4 Boss or Endless run) | Optional once per run | `"Watch Ad → Suryatej Blessing (+1 Flap & +15% Talon Damage)"` before tapping Fly. |
| **R5** | **Rewarded** | **Main Menu Daily Ashram Check-In** | Once per 24h | `"Watch Ad → Double Daily Shards"`. |
| **I1** | **Interstitial** | **On clicking `"Next Chapter"`** (ONLY after **Ch 1→2**, **Ch 2→3**, **Ch 3→4**) | Global cooldown `>= 150s` | Fires **after** user taps `"Next Chapter"` (natural transition). **NEVER before/after Ch 5 (*Moksha*).** |
| **I2** | **Interstitial** | **Failed Run `"Retry"`** (Ch 2–4 or Endless) | Only after **2+ fails**, declined R1, & `>= 150s` cooldown | Never fires on first failure; never pops up mid-gameplay. |
| **I3** | **Interstitial** | **Endless Mode Summary → `"Main Menu"` / `"Play Again"`** | Global cooldown `>= 150s` | Main interstitial engine once story chapters are finished. |
| **B1** | **Adaptive Banner** | **Main Menu & Katha Lore Codex ONLY** (Optional) | Hidden during all `Chapter_XX` scenes | **Strictly banned during flight**, because Left/Right bottom thumb controls cause accidental AdMob clicks. |
| **A1** | **App Open** | **Cold Launch / Foreground Resume** (after `>= 4h` away) | **Skip on 1st-ever install** & never stack with I1–I3 | Only use if app is **NOT** in Google Play *Designed for Families* (AdMob bans App Open Ads on child-directed apps). |

### B. Strict "Never-Ad" Zones (Zero-Tolerance Rules)
1. **Never during active flight, cutscenes, or boss phases** (no sudden popups when landing or tapping Action/Glide zones).
2. **Never around Chapter 5 (*Moksha*):** Zero interstitials or banners entering Ch 5, during Shri Ram’s dialogue, or after credits roll.
3. **Never on App Exit or Immediate Splash Tap:** Complies directly with AdMob’s Disallowed Interstitial policy.
4. **Never stack two full-screen ads:** Watching any **Rewarded Ad (R1–R5)** resets the `150s` Interstitial cooldown timer so players aren't punished with an Interstitial right after voluntarily watching a Rewarded Video.

### C. Unity `AdPlacementManager` Implementation Rules
* **Preloading:** Initialize Google Mobile Ads SDK in `Boot_Core.unity`, preload `RewardedAd` and `InterstitialAd` immediately, and auto-reload inside `OnAdFullScreenContentClosed` / `OnAdFullScreenContentFailed`.
* **Graceful Offline Fallback:** Always check `ad != null && ad.CanShowAd()`; if offline or unready, disable/gray-out optional Rewarded buttons cleanly (or show `"Ad loading..."`) without freezing the Retry/Continue flow.
* **Consent & Families Policy:** Integrate Google **UMP (User Messaging Platform)** on first launch; target **Teen / General Audience** rather than *Designed for Families* if using standard personalized AdMob mediation and App Open Ads.
* **Audio & Time Sync:** Pause `AudioListener.pause = true` and `Time.timeScale = 0f` before `Show()`, and restore cleanly on `OnAdFullScreenContentClosed` (dispatched back to Unity main thread).

