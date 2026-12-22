# 🚌 SG Bus Map

🌐 **Read in:** [English](https://github.com/zaniestp/sg-bus-map) · [中文](https://translate.google.com/translate?sl=en&tl=zh-CN&u=https://github.com/zaniestp/sg-bus-map) · [Bahasa Melayu](https://translate.google.com/translate?sl=en&tl=ms&u=https://github.com/zaniestp/sg-bus-map) · [தமிழ்](https://translate.google.com/translate?sl=en&tl=ta&u=https://github.com/zaniestp/sg-bus-map) · [日本語](https://translate.google.com/translate?sl=en&tl=ja&u=https://github.com/zaniestp/sg-bus-map) · [한국어](https://translate.google.com/translate?sl=en&tl=ko&u=https://github.com/zaniestp/sg-bus-map)  
<sub>Machine translation by Google Translate – the English version is the original.</sub>

A live 3D map of Singapore buses, with journey planning by bus, MRT and LRT.

**Open the app:** https://zaniestp.github.io/sg-bus-map/

It works in any modern phone or computer browser. You can also install it on your phone as the app **SGBus3D** (see [Install the app](#2-install-the-app)).

📄 *This guide is for **App v5.26 · Worker v2.12.2** (updated 16 Dec 2026). Your versions are shown at the bottom of ⚙ Settings. What changed in each version: [CHANGELOG.txt](CHANGELOG.txt).*

---

## Contents

1. [Quick start](#1-quick-start)
2. [Install the app](#2-install-the-app)
3. [The buttons at the top](#3-the-buttons-at-the-top)
4. [Searching](#4-searching)
5. [Bus stops and stations](#5-bus-stops-and-stations)
6. [🧭 Directions](#6--directions)
7. [I'm on board – bus or train](#7-im-on-board--bus-or-train)
8. [Favourites and saved routes](#8-favourites-and-saved-routes)
9. [Map extras – buildings, weather, birds and sounds](#9-map-extras--buildings-weather-birds-and-sounds)
10. [🚇 MRT stations on the map and platform crowds](#10--mrt-stations-on-the-map-and-platform-crowds)
11. [💬 Feedback – "How am I doing?"](#11--feedback--how-am-i-doing)
12. [Tips and troubleshooting](#12-tips-and-troubleshooting)
13. [Credits](#13-credits)
14. [For the app owner](#14-for-the-app-owner)

---

## 1. Quick start

1. Open the link above.
2. When the browser asks, **allow location**. The app uses it to find stops and stations near you and to follow your bus. It stays on your phone.
3. Type a bus number (e.g. `168`), a stop, an MRT station or a postal code in the search box. You can also tap **🧭** to plan a journey.
4. **Live bus times need an access code.** Request one from **zaniestp** on GitHub: https://github.com/zaniestp. Then tap ⚙ → **Access code**, type it in and tap **Save**. Without a code, the map, directions and stations still work; only the live arrival times show "Live times not available".

**Need help in the app?** Tap ⚙ → **❓ Help & manual** to open this guide in a new tab. If your phone is set to Chinese, Malay, Tamil, Japanese or Korean, it opens already translated.

---

## 2. Install the app

Install it and **SGBus3D** opens full screen from its own icon on your home screen (a lime-green bus), like any other app. Nothing goes through an app store.

**Android (Chrome):**
1. Open the app link in Chrome.
2. Tap ⚙ → **📲 Install app**, or open Chrome's ⋮ menu → **Install app**.
3. Confirm. SGBus3D appears on your home screen.

**Android app (APK) – the other way on Android:** a small Android app you install from a file. It opens the same app full screen, and it shows in your app drawer and phone settings like any Play Store app.
1. On your phone, open **https://github.com/zaniestp/sgbus3d-android/releases/latest** and download **SGBus3D-x.y.z.apk** (under *Assets*).
2. Open the downloaded file (from the download notification or the **Files** app).
3. The first time, Android asks to allow **Install unknown apps** for your browser or Files app – tap **Settings**, turn it **on**, then go back. If Play Protect warns that the app is unknown, tap **More details › Install anyway**.
4. Tap **Install**, then **Open**.

You only need one of the two Android ways. The APK needs Android 7 or later and Chrome on the phone. App updates still arrive by themselves (the app content comes live from this site); a new APK is only needed when its icon or name changes – install it over the old one and your favourites stay. Already installed through Chrome too? Your favourites usually show in both; if not, move them with ⚙ → **⭐ Favourites & saved routes** → **📤 Export** / **📥 Import**.

**iPhone (Safari):**
1. Open the app link in **Safari** (this doesn't work in Chrome on iPhone).
2. Tap the Share button (□↑) → **Add to Home Screen** → **Add**.

**Updates:** new versions arrive by themselves. When you see **"🔄 New version ready – tap to update"**, tap it.

**No signal?** The installed app still opens, with your favourites and saved routes. The map and live times need the internet.

Once installed, ⚙ shows **✓ Installed as an app**.

---

## 3. The buttons at the top

| Button | What it does |
|---|---|
| 🔍 Search box | Buses, stops, MRT/LRT stations, roads, postal codes, blocks and buildings |
| 🧭 | Directions – plan a journey by bus and/or train |
| 🚌 | **I'm on board** – follow the bus or train you're on and get an alert before your stop |
| ↺ | Restart – clears everything and goes back to the map |
| ⚙ | Settings |

On the map:

| Button | What it does |
|---|---|
| ◎ | **Tap once** – go to my location. **Tap again** – the button turns blue and the map **follows you with your direction up**: you stay in the middle and the way you're walking or riding points to the top of the phone. The direction comes from GPS only, so it turns once you've moved a few metres; standing still, the map just keeps your last direction. **Tap a third time** (back to north up), **drag the map** or **tap the compass** to stop. On a bus trip ◎ follows the bus instead |
| 📍 | Drop a marker in the middle of the screen (up to 3) – see [Markers](#markers) below |
| 👁 | Clean screen – hides the buttons so you can enjoy the map. Tap **👁 Show** or double-tap the map to bring them back |
| Compass (red needle) | The red tip always points **north**. **Tap** – turn the map north up (keeps the 3D tilt). **Double-tap** – north up and flat (top-down). On board a bus, tap switches between **↑ bus direction up** and **N north up** (small badge). **Long-press, then drag** to move it – let go and it docks to the nearest side; the position is remembered (separately for portrait and landscape). ⚙ Settings: **🧭 Show compass** on/off and **Reset position** |

### Markers

📍 Markers are visual cues while you look for a place – e.g. the block you're visiting, the entrance you want, where you parked.

- **Up to 3 pins**, numbered and coloured: **1 red, 2 orange, 3 purple**.
- **Drop one** with the **📍** button (it lands in the middle of the screen), or with **📍 Mark** on an address card, a business card, a place card or a favourite.
- Each pin has a **dotted line** from your blue dot, in its own colour, labelled with the **distance** (e.g. *≈ 350 m*). It updates as you move.
- **Drag a pin** to move it – the line and distance follow.
- **Tap a pin** for **🎯 Centre on it**, **🗑 Remove this marker** and **🧹 Clear all markers**.
- Markers are **kept on your phone** until you remove them, even after closing the app.
- When you get within about 20 m you'll see **"📍 Reached marker 1"**.
- The distance is a **straight line**, so the real walk is usually a bit longer.

---

## 4. Searching

Type in the search box at the top. Results appear as you type:

| You type | You get |
|---|---|
| `168`, `903M` | The bus route on the map with live buses, and a list of all its stops |
| `46009`, `Woodlands Int` | A bus stop with its next arrivals |
| `NS9`, `te2`, `Dhoby Ghaut`, `woodlands mrt` | 🚇 MRT / LRT stations – by name or station code |
| `Tampines St 82` | A road, with all its bus stops |
| `520844`, `844 Tampines St 82`, `Albert Complex` | Addresses and buildings |

**A bus's stops:** when you open a bus, the panel lists all its stops in order (number, name, code and road):
- the stop **📍 near you** is highlighted, and the list opens there,
- **⇄ Other direction** switches to the return route (for buses with two directions),
- tap a stop to see its buses ([Bus stops](#5-bus-stops-and-stations)), or tap its **📍** to zoom the map to it.

Your ⭐ favourites always show first. If there's only one match, pressing **Go** opens it straight away, whether it's a bus, stop, station or road.

**⭐ My stops:** tap the search box while it's empty to see your saved stops with the next times of your pinned buses (★), e.g. `★ 903 4 min · ★ 911 7 min`. One tap opens the stop.

**🏪 Businesses:** type a shop or company name, e.g. *goodwill bird* – add the block number to narrow it down: *goodwill bird 154*. After a moment a **🏪 Businesses** list appears below the other results:
- **📍 On the map** – places on OpenStreetMap. Tap one to fly there and open its place card (opening hours, phone, website when listed).
- **🏢 Registered (ACRA)** – businesses registered with ACRA (Singapore's official business register, via data.gov.sg). Live businesses only. **✓ Blk 154** shows the ones at the block you typed. Tap one to fly to its registered address: the card shows the business type, **📮 Registered address (ACRA)**, registered since / UEN, and **🧭 Go**, **☆ Save**, **🔎 Google Maps** (reviews, photos, opening hours – opens in your browser) and **📋 Copy**.
- Note: the ACRA address is where the business is *registered* – usually the shop, but some register at an office elsewhere.

**‹ Results – going back:** after you open something from the search results (a bus, stop, station or address), tap **‹ Results** in the panel to see the same list again. Your phone's **Back** button (or a back swipe) does the same thing, one step at a time, so you won't leave the app by accident.

**Tip:** long-press any building on the map to see its name, block number, street, postal code and what it's used for (see [Buildings](#9-map-extras--buildings-weather-birds-and-sounds)).

---

## 5. Bus stops and stations

**Bus stop:** tap a stop on the map, in the search results or in a bus's stop list. You'll see its buses with their live times. From there you can:
- tap **📍 Go** to zoom the map to the stop,
- tap **‹ 168 stops** to go back to the bus's stop list (when you came from one). The bus you came from is shown big at the top, with its next times,
- switch the order with **🔢 By number** (2, 10, 168, 168A …) or **⏱ Soonest first**. The app remembers your choice,
- tap **☆** next to a bus to **pin it to the top** at this stop (it turns **★** and gets a light yellow background). Pins are per stop, so you can pin different buses at your home stop and your school stop. Tap ★ again to unpin,
- tap a bus number to see its route,
- tap **🧭 Directions here** to plan a trip to the stop,
- tap **☆ Save stop** to save it as a favourite. A saved stop shows **★** before its name and a **★ Saved stop** button (tap it to edit or delete).

Buses that aren't running right now are shown faded at the bottom, unless you've pinned them.

**MRT / LRT station:** the station card shows:
- its lines and codes, e.g. `NS9 · North South Line`, `TE2 · Thomson-East Coast Line`,
- **Platform crowd now** – one line per platform, e.g. `NS24 🟢 Not crowded`, `NE6 🔴 Crowded`, with how long ago it was updated (see [platform crowds](#10--mrt-stations-on-the-map-and-platform-crowds)),
- every **exit**, with the bus stops next to it and their buses. Tap an exit to zoom to it,
- **🧭 Directions here**, **🧭 From here** and **☆ Save**.

A station that hasn't opened yet shows **🚧 Opens 26 Dec, 12 pm** (for example) instead of the crowd, and journeys don't use it until then.

**Station exit:** with the 🚇 map layer on, tap a yellow exit tag (A, B, 1, 2 …) on the map. The card shows *Exit B · Dhoby Ghaut MRT*, the bus stops next to that exit with walking distance and their buses, and **📍 Start here**, **🏁 End here** and **🚇 Station**.

---

## 6. 🧭 Directions

Tap **🧭** at the top. The planner has three tabs:

**① Start** – where you're starting from:
- 📍 My location, a favourite, a bus stop, an MRT station, or any address or building.
- For an address, the app shows the map with nearby stops **and MRT / LRT stations** highlighted (stations are the bigger dots in their line colour). **Tap the stop or station you want**, or pick **☰ List**, or let the app choose the best stop (**✨**).
- **🚏 Pick a stop on the map** shows the stops and stations around where the map is showing (for your start: around you). Moved the map somewhere else, e.g. to Changi Airport? Tap **🔄 Here** on the bar at the bottom to list what's there.
- You can change your mind at any time. Tap the tab again and choose something else.

**② End** – where you're going. You choose it the same way.

**📍 Stops on the way (up to 3)** – tap **➕ Add a stop on the way** to pass through somewhere first, e.g. *Blk 32 Marsiling Drive → 📍 Novena MRT → Pek Kio Market*. A **📍 V1** tab appears between Start and End (V2, V3 for more). Choose the place the same way: an address, bus stop or MRT station. For each stop on the way you can set:
- **how you travel on from it:** **Any**, **🚌 Bus only** or **🚇 MRT ok**,
- **how long you stay:** **Straight on**, **15 / 30 / 60 min**, or **Until I tap Continue**,
- **🗑 Remove this stop**.

Each part of the trip is planned on its own and then joined into whole trips. In the routes, a stop on the way shows as a purple **📍V1** chip (⏸ if you stay), and the time includes your stay. On the map it's a purple **V1** marker; in the route details it's a **V1** step with the walks either side.

**③ Routes** – up to 5 suggestions, best first.

**🚶 Walk instead of a short ride:** if a route has a bus ride of only 1 or 2 stops, the app also checks whether you could simply walk to the next bus, for example by crossing the road and catching it on the other side instead of riding one stop and coming back. When walking takes no more than about 4 minutes longer, the walking version is shown first, marked in green, e.g. *"🚶 Walk 40 m instead of 1 stop on bus 65 / 129 – about 8 min faster"*. The bus version stays in the list too, just after it. If the walk turns out much slower once live bus times arrive, it's dropped.

### Reading a route

Each route shows its parts in order:

| Sign | Meaning |
|---|---|
| 🚶 4 | Walk, about 4 minutes |
| 🚌 903 / 903M | Bus – any of these buses will do |
| 🚌 129 \| 298 | Last bus – either one, but they stop at different stops |
| 🚇 NSL | MRT, in its line colour |
| 🚈 BPLRT | LRT |

MRT line colours: 🔴 NSL North South · 🟢 EWL East West · 🟣 NEL North East · 🟠 CCL Circle · 🔵 DTL Downtown · 🟤 TEL Thomson-East Coast · ⚪ LRT lines are grey.

The card also shows the time, roughly when you'll arrive, the walking time and when the next bus you can still catch arrives.

### Route options

| Option | What it does |
|---|---|
| ⚡ Fastest | Quickest overall |
| 🔁 Fewest | Fewest changes |
| 🚶 Least walk | Least walking |
| ⏰ Peak buses | Include peak-hour-only buses (City Direct 6xx and express "e" buses). Routes using a peak bus that isn't running now are greyed out under **⏸ Not running now** |
| 🚇 MRT | Include MRT and LRT. **Turn it off for buses only.** The app remembers your choice |

### Route details

Tap a route to see every step:
- where to walk, and which **station exit** to use,
- where to board, how many stops or stations, which direction the train is going ("towards Marina South Pier"), and where to get off,
- live times for the buses; for trains, how often they come and **how crowded the platform is** where you board, e.g. *trains every ≈ 5–7 min · platform 🟠 busy*,
- your own walking notes for the destination, if you've saved any (see [Favourites](#8-favourites-and-saved-routes)).

### The route on the map

When a route is shown, the map makes it easy to follow:

| On the map | Meaning |
|---|---|
| Coloured line with white **›** arrows | A bus ride, in the direction the bus goes. Each bus has its own colour: 1st **blue**, 2nd **magenta**, 3rd **orange-red** (a 4th is teal). Trains use their MRT line colour |
| Fainter line | Another bus in the same step that takes a slightly different way |
| Big numbered circle ① ② ③ | **Board** here – with the label, e.g. *"Board 65/129 · St. Hilda's Sec Sch"* |
| Hollow circle | **Get off** here – e.g. *"Get off · Opp Blk 945"*. If you change bus at the same stop, only the next ① ② ③ circle is shown |
| Grey dashed line with a 🚶 tag | Walk, with the distance, e.g. *🚶 170 m*. **🚶 50 m cross** means cross the road to the stop opposite. Tags for very short walks appear when you zoom in |
| **A** / **B** | Your start and your destination |

While you look at a route plan, live buses are hidden and the building colours fade, so the route stands out. Live buses come back when you tap **▶ Start journey**.

**Zoom to a step:** tap any step in the list (a walk, a bus, a train, A or B) to zoom the map to just that part. The step is highlighted. Tap the **time at the top** (or the coloured route bar) to see the whole trip again. Everything is kept above the panel, so nothing hides behind it.

### Changing a route

**Change a suggested route.** Tap **✏️ Edit this bus** (or train) under a step:
- **☑ / ☐** – tick or untick a bus to keep only the ones you want,
- **🔄 Swap bus / Other line** – take a different bus or line,
- **🏁 Get off elsewhere** – choose a different stop or station. The rest is planned again from there,
- **🚏 Board elsewhere** – choose a different stop,
- **✓ Done** – close the edit buttons.

Below the steps:
- **➕ Add a stop on the way** – pass through a place you choose (see above),
- **🚫 Avoid a bus / line** – plan again without it, for this trip or always,
- **⭐ Save route** – keep this exact route,
- **▶ Start journey** – step-by-step guidance (see below).

### Train disruptions

If there's an MRT or LRT disruption, a **⚠ red banner** shows what's affected. Routes through the affected stations are left out. Tap **Use the line anyway** if you still want them.

### Night time

Trains run from about 5:30 am to 11:45 pm. Outside these hours the app shows buses only and tells you why.

> Times are estimates. Bus times are live when available. Train times are worked out from the distance between stations.

---

## 7. I'm on board – bus or train

Tap **🚌** at the top. Choose the tab: **🚌 Bus** or **🚇 MRT / LRT**. The app remembers which one you used last.

### On a bus

1. Enter the bus number you're on.
2. Pick the direction, or let GPS work it out once the bus moves.
3. Choose the stop you're getting off at.
4. The map follows your bus. Your phone **beeps and vibrates** before your stop.

### On a train

1. **Boarded at** – the app suggests the nearest station. Tap ✎ Change to pick another (by name or code, e.g. `NS8`).
2. **Getting off at** – type the station.
3. Tap **Start ▶**.

The train view shows:
- the next station and how many minutes away it is,
- every station on the way with an estimated time,
- **🔔 "Get off at the next station"** – an alert with beep and vibration, and which exit to use.

Underground there's usually no GPS, so the app works out where you are in three ways:
- **🧭 Motion sensor** – your phone feels the train stopping and starting, and the app counts the stations. It pauses the times while the train stands still between stations (**⏸ Train standing still**).
- **📍 GPS** – whenever your phone gets even a rough fix near a station (for example above ground or at some stations), the app moves to that station by itself.
- **⏱ Time** – otherwise it estimates from the time since you boarded.

A small line under the next station tells you which one it's using. If the position is ever wrong, **tap the station you're at**, or use **◀ ▶**.

When you arrive, tap **🏁 I'm at …** to see the station's exits and the buses next to them.

If your trip needs a change of line, the app guides you through each line in turn.

### Alerts when you're in another app

Alerts can pop up as **phone notifications**, so you won't miss your stop while you're using another app or the screen is off.
- The first time you start a trip, your phone asks to **allow notifications**. Tap **Allow**.
- You get a notification as your bus or train approaches your stop, and when it's time to get off. Tap it to go back to the app.
- Turn it on or off in ⚙ → **🔔 Stop alerts as notifications when I'm in another app**.
- On iPhone, notifications only work in the installed app (see [Install the app](#2-install-the-app)), not in Safari.

### Following a planned journey

After **▶ Start journey** in Directions, the app takes you one step at a time:
- **Bus step:** go to the stop, tap the bus you're waiting for, and it follows that bus and tells you when to get off.
- **Train step:** tap **▶ I'm on the train** once you're on board.
- It moves on to the next bus or train by itself.
- **Stop on the way:** when you get off there, it tells you, then shows a **📍 Stop on the way** screen. If you set a stay time it counts down and reminds you (with a notification) when it's time to move on; **Until I tap Continue** waits for you. Tap **▶ Continue** to carry on with the next bus or train.
- At the end, it shows the walk to your destination, with your walking note if you saved one.

**Starting part-way through** – already at a later stop, or already on the bus?
- When you tap **▶ Start journey**, the app checks your GPS. If you're at a later boarding stop it asks *"📍 You're at Woodlands Int – start from step 2?"*; if you're moving along a later bus route it asks *"🚌 Looks like you're on the 858 – Yes, I'm on 858?"*. Tap **No, from the beginning** to start at step 1 as usual.
- Or pick it yourself: in the route details every later step has **▶ Start here**.
- On a bus step, **🚌 I'm on 858** (under *Already on board?*) skips the waiting and tracks your bus straight away from GPS, with the get-off alert set.
- **☰ Steps** (on the journey and on-board screens) lists all steps – tap the one you're at to jump there.
- Steps and stops on the way before the one you start at are skipped.

**Already on a bus without a plan?** On the on-board screen (or while waiting for a bus) tap **🧭 Where to next?** and choose your destination – e.g. you're on the 168 and want Changi Airport Ter 1. The app plans on from your bus: it checks the stops still ahead as places to get off and change, and lists the best trips, e.g. *🚌 168 (on it) › 🚌 858 – get off Aft Punggol Rd*. Tap one, then **▶ Continue on this route**: your bus keeps being tracked, the get-off alert moves to the new stop, and the journey carries on to the next bus as usual. **✕** takes you back to your bus with nothing changed. Stops on the way work here too.

Lost or changed plans? Tap **🔄 Re-plan from here**.

---

## 8. Favourites and saved routes

**Save a place:** tap **☆ Save** on a stop, station, address or a place in Directions. Choose an icon (🏠 🏫 🏢 …) and a name. Add **details** like a unit number, e.g. `#06-07 to 12`.

**Walking notes:** for a favourite, add a note for each stop you might get off at, e.g. *"Cross the road to Gate 4"*. The note appears at the end of your journey.

**Save a route:** open a route in Directions and tap **⭐ Save route**. Saved routes show at the top of 🧭 Directions.

**Pinned buses:** the buses you've starred (★) at each stop – see [Bus stops](#5-bus-stops-and-stations).

**Manage them:** ⚙ → **⭐ Favourites & saved routes**. You can reorder (↑), edit (✎), rename or delete them.

**Move to another phone:** favourites are kept on this phone only.
1. Tap **📤 Export (copy)** and send the copied text to your other phone, e.g. by message to yourself.
2. On the other phone, tap **📥 Import** and paste it.

Export and import include your places, saved routes and pinned buses.

---

## 9. Map extras – buildings, weather, birds and sounds

All of these are in ⚙ Settings.

- **Theme:** Auto (yellow in the morning, white in the day, dark at night), or choose one.
- **Colour buildings by use:** zoom in close to see what each building is used for, with block numbers and names. Hide the legend with ✕ and bring it back with 🎨.

  | Colour | Meaning |
  |---|---|
  | 🔵 Residential | Homes – HDB blocks and private homes |
  | 🟠 Shopping | Shops and malls |
  | 🔴 Food | Hawker centres, food courts and restaurants |
  | 🟣 Offices | Office buildings and business parks – often with a 🔴 food or 🟠 shop band on the ground floor |
  | 🩷 School | Schools (each school's name is shown once, on its main building) |
  | ⚪ Other / no info | Anything else, or no official information |

  **Colours only come from official information – no guessing.** The app uses the HDB property list (which says if a block has homes, shops, a market or a hawker centre), the MOE school list, URA's list of private homes (from data.gov.sg, updated every month) and OneMap addresses, plus what the map itself shows (a school's grounds, a mall, shops inside). **Food licences (SFA):** the Singapore Food Agency's list of licensed eating establishments gives the real premises address of each restaurant, café and food stall. A building with 3 or more is 🔴 Food if nothing else explains it, and an office building gets a food band on the ground floor. Long-press a building to see **🍴 Food inside (SFA licences): Burger King, Ayam Penyet President, …** – the names are the licence holders, so a few look like company names.

For a building none of these explain, the app also counts the businesses registered there with **ACRA** (data.gov.sg): many food & drink businesses → 🔴 Food, many shops → 🟠 Shopping, many offices → 🟣 Offices (with a food or shop band at the bottom when there's a food court or shops too). It needs at least 5 food/shop or 10 office businesses, because a company's registered address isn't always where it trades. If nothing explains a building, it stays grey (**Other / no info**), e.g. a bin centre or an electrical substation.

  **Long-press a building** to see its address and **🎨 its colour and where that came from**, e.g. *"🎨 School · MOE school list"*. A school building shows only the school's own address.
- **Places – shops, food, banks and more:** tap any small place icon on the map (e.g. McDonald's, UOB, FairPrice inside Causeway Point). A card shows its name, type and the building it's in, then a moment later any extra details from OpenStreetMap:
  - 🕘 opening hours, with **Open now** / **Closed now** worked out for you
  - 🏬 unit or level, 📞 phone (tap to call), 🍴 kind of food, ♿ wheelchair access

  Buttons: **🌐 Website** (when there is one) and **🔎 Google Maps** (reviews and photos) open in your browser; **🧭 Go** gives directions; **☆ Save** keeps it with your saved places. Only details that OpenStreetMap actually has are shown – many small shops have just a name. Details are remembered for the day. If the lookup is busy you'll see *"More details not available right now"*.
- **What's inside a building:** tap or long-press a building such as a mall. If the map shows places inside, the card has **🛍 Inside: 31 places** – tap it for a list grouped into Food & drink, Banks & money, Shops, Services and more. Tap a place to zoom to it and open its card.
- **Weather animation:** live rain and clouds from the NEA 2-hour forecast. ⚡ Lightning flashes when lightning is detected nearby. **Preview** cycles through all the effects. You can also dim the weather or turn it off during a trip.
- **Day and night effects** – birds on the rooftops when you zoom in to street level:
  - 🟡 **Orioles** and ⚫ **crows** in the daytime. They fly off when startled.
  - 📢 **Koels** – the famous "ko-EL!" bird. A glossy black bird with a red eye that sits still on a rooftop. Loudest at dawn (about 5:30–8:30 am), a bit in the late afternoon, rarely at midday. It calls in rising series of up to 8 "ko-EL"s that get higher and louder, just like the real one. Switch it off in ⚙ if it drives you mad too.
  - 🌙 **Nightjars** at night.
  - Birds don't come out in the rain, but nightjars still call. Tap a bird to hear it. Use the **Bird frequency** slider to see them more or less often.
- **Sounds:** gentle bells, rain and thunder during a trip, plus bird calls (oriole, crow, nightjar, koel). Each one can be switched on or off, and each bird has a ▶ button to hear it. There are two volume sliders and **▶ Preview sounds**. During a trip, tap the 🔊 button to mute everything (🔇), and tap again to unmute.

---

## 10. 🚇 MRT stations on the map and platform crowds

**Switch:** ⚙ → **🚇 MRT stations & exits on the map**. It's on unless you switch it off.

| Zoom | What you see |
|---|---|
| Whole island | A small dot in the line colour for each station. Interchanges have a ring in the second line's colour |
| A few streets (zoom 14+) | A station **code badge** in line colours, like the LTA map – e.g. `EW16 \| NE3 \| TE17` for Outram Park – with the name under it and a **crowd person icon** above it |
| Street level (zoom 16+) | Yellow **exit tags** (A, B, 1, 2 …) at every exit |

Where stations are close together, some badges wait until you zoom in so they don't overlap. While the switch is on, the map's own blue train and escalator icons are hidden, so nothing shows twice. The layer hides while you're on board.

- **Tap a badge or dot** → the station card (lines, platform crowd, exits, directions).
- **Tap an exit tag** → the bus stops next to that exit, with **📍 Start here** / **🏁 End here** for a journey.
- **Not open yet?** A new station shows a **grey** badge with its opening time, e.g. *Sungei Bedok (opens 26 Dec, 12 pm)*. From that time it turns into a normal station the next time you open the app.

**Platform crowds** come live from LTA and are updated about every 10 minutes:

| Icon | Meaning |
|---|---|
| 🟢🟢🟢 three green people | Not crowded – plenty of space |
| 🟢🟠🟠 one green, two amber | Busy |
| 🔴🔴🔴 three red people | Crowded – packed |
| grey people with **!** | No reading right now |

LTA gives three levels only, so "almost empty" and "a few people" both show as three green.

It's for the **whole platform** of that line (an interchange has one per line) – not for a carriage, so it can't tell you which carriage is emptiest. On the map, a station shows its busiest platform. You also see it on the station card and next to each train in a journey plan.

---

## 11. 💬 Feedback – "How am I doing?"

Now and then a small card asks **"How am I doing?"** with 5 faces: 😞 Bad · 🙁 Not good · 😐 OK · 🙂 Good · 😍 Love it.

- 😞 or 🙁 opens a box – *"What went wrong?"* – for up to **50 words** (a counter shows how many). Tap **Send**, or **Skip** to send just the face.
- 😐, 🙂 or 😍 says thanks, with an optional **✍️ Add a comment**. Leave it and the card closes by itself.
- **When it asks:** at about the 5th, 10th and 15th time you open the app, then every 12–17 times. Only on the plain map – never during a trip or journey. It stops after you've sent 7 ratings, or straight away with **Don't ask again**. **Not now** just skips this time.
- **Any time:** ⚙ → **💬 Send feedback**.
- **What's sent:** the face, your comment, the app version, and whether you use the Android app, the installed app or a browser. **No location, no name, no ID.** Please don't type names or phone numbers. With no signal, it's sent later.

---

## 12. Tips and troubleshooting

| Problem | Try this |
|---|---|
| A new feature isn't there / app looks old | Tap **"🔄 New version ready"** if you see it. Otherwise close the app (or tab) completely and open it again. Your versions are shown at the bottom of ⚙ Settings |
| Home-screen icon still looks old | Android can take a day to update it. To see it straight away, uninstall and install again. On iPhone, remove it and **Add to Home Screen** again |
| "Live times not available" | You need an access code. Request one from zaniestp on GitHub (https://github.com/zaniestp), then enter it in ⚙ → Access code. If you already have one, check it's typed exactly right |
| "📴 No signal" | The map and live times need the internet. Your favourites and saved routes still work |
| No sound | Turn the media volume up. On iPhone, also switch off silent mode. During a trip, check the sound button shows 🔊, not 🔇 |
| No notification for my stop | Check ⚙ → 🔔 Stop alerts as notifications is ticked, and that notifications are allowed for your browser or the app in the phone settings. On iPhone, use the installed app |
| A building is grey | There's no official information about its use, so the app doesn't guess. Long-press it to see what's known |
| Route on the map is hard to follow | Tap a step in the list to zoom to it. Tap the time at the top for the whole trip |
| Location not found | Allow location for your browser (or the installed app) in the phone settings, then tap ◎ |
| Map doesn't turn when following (◎ blue) | The direction comes from GPS, so start walking – it turns after a few metres. Standing still it keeps the last direction. Under roofs or between tall blocks GPS is weaker, so turns may lag |
| "Up to 3 markers" | Tap a pin and remove it (or **🧹 Clear all markers**), then drop a new one |
| Train position wrong | Tap the station you're at in the train view |
| No MRT badges on the map | ⚙ → tick **🚇 MRT stations & exits on the map**, then zoom in. Badges show from zoom 14, exits from zoom 16 |
| Platform crowd says "– no reading" | LTA has no reading for that platform right now (common on LRT and for new stations). Try again later |
| A bus in a saved route has changed | Open the route and tap the leg marked ⚠ → Swap |
| Route seems odd | Times are estimates. Try ⚡ / 🔁 / 🚶 or edit the route |

Keep the screen on during a trip. The app tries to stop the phone from sleeping while you're on board.

---

## 13. Credits

Made by **zaniestp** · https://github.com/zaniestp/sg-bus-map

- Bus arrivals, train alerts and platform crowds: LTA DataMall
- Addresses and buildings: OneMap / SLA
- Building use: HDB Property Information, MOE school list, URA dwelling units, SFA licensed eating establishments and ACRA Information on Corporate Entities (data.gov.sg)
- Businesses: Entities Registered with ACRA (data.gov.sg, Open Data Licence) and OpenStreetMap (Photon search)
- Weather and lightning: NEA (data.gov.sg)
- Map: OpenFreeMap · © OpenStreetMap contributors
- Bus routes: sgbusdata
- MRT/LRT stations and exits: sgraildata (MIT licence) / LTA
- Bird recordings (nightjar, oriole, crow, koel): zaniestp

This guide is for **App v5.26 · Worker v2.12.2**. Your versions are shown at the bottom of ⚙ Settings, and in the credits (tap the Settings title 5 times).

---

## 14. For the app owner

These notes are for whoever runs the app and its Cloudflare Worker. Users can skip this.

**Reading feedback**
- Cloudflare dashboard → **Storage & Databases → Workers KV → FEEDBACK → KV Pairs**. Type `fb:` in *Search keys by prefix*. Each name is the time and the face, e.g. `fb:2026-12-10 17:30:05 r2 a1b2c3` (`r1` = 😞 … `r5` = 😍); open it for the comment, app version and how the app was opened. Keys starting `rl:` are the daily limit (5 per connection per day) and delete themselves.
- **Download everything as a spreadsheet:** open `https://sg-bus-proxy.zanyzanzen.workers.dev/feedback.csv?key=` followed by your feedback password (the Cloudflare secret `FEEDBACK_KEY`). Newest first. A wrong password just shows "Not found". Never share the full link.

**MRT station check (run by hand)**
- Run it when you want new station data or exits – e.g. the exits for Bedok South, Sungei Bedok and Xilin, once the open data has them: **Actions → Check MRT station data → Run workflow**. It compares the app's station list with the open data (sgraildata) and, if anything changed – a new station, renamed code, new exits – opens a **pull request** with a short report. Nothing changes until you merge it. A line marked **⚠** needs a person to finish it first. (It no longer runs every month – no new stations are planned for 2027.)
- One-time setting: **Settings → Actions → General → Workflow permissions → Read and write permissions**, and tick **Allow GitHub Actions to create and approve pull requests**.
- Big openings are announced before the open data catches up – those can be added by hand with an opening time, as done for Bedok South, Sungei Bedok and Xilin.

**Fixing a building's colour**
- Open **building-fixes.json** in the repo on GitHub → ✏️ edit → add a line with the postal code, e.g. `"737663": { "cat": "commercial", "low": "food", "note": "1 North Coast – offices with a food court" }` → **Commit changes**. `cat` is one of residential, food, shop, commercial (offices), school, other; `low` (optional) colours the ground floor. It beats every other source and shows up within a minute or two (no new app version needed).

**Bus stops and routes** update by themselves (loaded live from sgbusdata). **Building data** (places.json and eats.json – HDB, MOE, URA, SFA and ACRA lists) rebuilds on the 3rd of each month (**Actions → Build places data → Run workflow** to do it now; the ACRA part downloads 27 files and takes 10–20 minutes).

**Keeping the Worker safe (Worker v2.12)**
- Turn on two-factor sign-in for Cloudflare and GitHub.
- Access codes: `APP_PASSWORD_1` is yours – it is never locked out and clears a lockout, so make it **16+ random characters**. `APP_PASSWORD_2` and `APP_PASSWORD_3` (optional) are for sharing, e.g. family and friends – each can be changed without affecting the others. Use 12+ characters for those and for the feedback password.
- Built-in guards: 10 *different* wrong codes from one connection → codes 2 and 3 are locked out for an hour on it (a phone repeating one old code only counts once; your code 1 still works and lifts the lockout) (switch Wi-Fi ↔ mobile data if it's you); over 300 requests a minute → paused for a minute; only the app's own website may call it from a browser (Cloudflare variable `ALLOWED_ORIGINS` to change that, e.g. when testing from another site).

**Keys:** only the data.gov.sg key (`DATAGOV_KEY`) has an expiry date – data.gov.sg emails 3 months, 1 month, 3 weeks and 1 week before. Make a new key and paste it into the Cloudflare secret. The LTA key, OneMap login, access codes and feedback password don't expire; if you change your OneMap password, update `ONEMAP_PASSWORD` too.
