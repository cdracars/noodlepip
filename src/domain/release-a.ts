// Original MIT-licensed Noodlepip cards, stories and checks, written with AI
// assistance. Sources, terms and review limits: docs/release-a-provenance.md.
// Type-only imports: catalog, stories and checks may import this module.
import type { Idea } from "./catalog.ts";
import type { ComprehensionCheck } from "./checks.ts";
import type { Story } from "./stories.ts";

const spacePlace = "https://spaceplace.nasa.gov/seasons/en/";
const nwsSeasons = "https://www.weather.gov/lmk/seasons";
const nceiSeasons =
  "https://www.ncei.noaa.gov/news/meteorological-versus-astronomical-seasons";
const tides = "https://oceanservice.noaa.gov/education/tutorial_tides";
const groundwater =
  "https://www.usgs.gov/water-science-school/science/groundwater-flow-and-water-cycle";
const aquifers =
  "https://www.usgs.gov/water-science-school/science/aquifers-and-groundwater";
const developing = "https://pubs.usgs.gov/gip/dynamic/developing.html";
const weatherClimate = "https://www.ncei.noaa.gov/news/weather-vs-climate";
const normals =
  "https://www.ncei.noaa.gov/products/land-based-station/us-climate-normals";
const oceanFacts = "https://oceanservice.noaa.gov/facts/weather_climate.html";

export const releaseAIdeas: readonly Idea[] = [
  {
    id: "discovery-a-seasons-distance",
    title: "Earth is farthest from the Sun in July",
    topic: "Science",
    body: "It is tempting to explain summer by saying Earth swings closer to the Sun. NASA's figures point the other way for northern readers: the closest approach, about 91.4 million miles, comes in January, and the farthest, about 94.5 million, comes in July. A three-million-mile difference sounds large until you set it beside the whole distance. As an editorial test, ask what distance alone would predict: one shared summer for the entire planet. Opposite seasons in Chile and Canada break that prediction. The limit is that distance is a small influence, not literally zero.",
    prompt:
      "What would you expect to see worldwide if distance alone made the seasons?",
  },
  {
    id: "discovery-a-seasons-steady-axis",
    title: "The tilt stays put while Earth travels",
    topic: "Science",
    body: "Earth does not rock back and forth to make summer and winter. NASA describes a tilted axis that keeps pointing in the same direction as the planet goes around the Sun. Around June the North Pole leans sunward; around December, on the far side of the orbit, the same lean leaves it facing away. Try our tabletop version: carry a slanted pencil around a lamp without turning your wrist, and watch which end leans toward the light. The pencil is only a model. It ignores true scale, and it pictures a single year rather than much longer spans.",
    prompt:
      "If the axis keeps its direction, what changes between June and December?",
  },
  {
    id: "discovery-a-seasons-flashlight",
    title: "Slanted light has more ground to cover",
    topic: "Science",
    body: "The National Weather Service suggests shining a flashlight straight at paper, then tilting the paper. The bright circle stretches into an ellipse: the same light, shared across more surface. Sunlight arriving at a low angle is spread out in a similar way, so each patch of ground takes in less energy. That helps explain why a low winter Sun warms weakly. An everyday comparison of ours is one spoonful of jam on a small cracker versus a whole slice of toast. The model isolates angle; clouds, oceans, altitude and day length also shape how warm your afternoon feels.",
    prompt:
      "In the flashlight test, what changes when the paper tilts, and what stays the same?",
  },
  {
    id: "discovery-a-seasons-equinox",
    title: "Equinox days are not exactly twelve hours",
    topic: "Science",
    body: "Equinox means equal night, yet sunrise and sunset tables rarely show a perfect split on that date. The National Weather Service gives two reasons. Sunrise counts from the Sun's leading edge and sunset waits for its trailing edge, so a disk gets more daylight than a point would. The atmosphere also bends light, lifting the Sun's image when it is really below the horizon. Suppose your local table lists a few minutes over twelve hours; that is no misprint. The equal date shifts with latitude, so there is no single balanced day for every town.",
    prompt: "Which two effects add daylight to the simple equinox picture?",
  },
  {
    id: "discovery-a-seasons-two-calendars",
    title: "Two calendars can disagree about winter",
    topic: "Science",
    body: "Ask when northern winter begins and two careful people may answer differently. NOAA's NCEI explains that astronomical seasons follow Earth's position, with winter starting near December 22, while meteorological winter is simply December through February. Astronomical seasons vary from 89 to 93 days and their dates move, which makes year-to-year statistics awkward. Whole months are easier to compare. So a December 10 snowfall can be winter in a climate report and autumn by the solstice. Neither label is wrong, and neither promises when cold will arrive where you live. Southern Hemisphere seasons are reversed.",
    prompt:
      "Which season definition would you use to compare forty years of records, and why?",
  },
  {
    id: "discovery-a-tides-distance",
    title: "The nearer Moon outpulls the mightier Sun",
    topic: "Science",
    body: "The Sun has roughly 27 million times the Moon's mass, so why does the Moon lead our tides? NOAA's tutorial explains that tide-generating force weakens with the cube of distance. The Sun is about 390 times farther away, and 390 cubed is about 59 million. Divide 27 by 59 and the Sun's tidal effect comes out near half the Moon's. A useful habit is to ask how quickly an influence fades before comparing sizes. These are rounded figures for tidal force, not for overall gravity, where the Sun's pull on Earth is much stronger.",
    prompt: "Why can a much smaller body have the larger effect on tides?",
  },
  {
    id: "discovery-a-tides-lunar-day",
    title: "The tide's clock runs fifty minutes long",
    topic: "Science",
    body: "If high water meets your favorite rock at noon today, do not expect it at noon tomorrow. NOAA describes a lunar day of 24 hours and 50 minutes: while Earth spins, the Moon moves along in the same direction, so a given place needs extra time to face it again. Where two highs arrive per lunar day, they come about 12 hours and 25 minutes apart. In this simple pattern, tomorrow's matching high falls near 12:50. Real shorelines run earlier or later, so use official local tide predictions, never this shortcut, when safety depends on timing.",
    prompt: "Why does the same place need extra time to face the Moon again?",
  },
  {
    id: "discovery-a-tides-spring-neap",
    title: "Spring tides are not about springtime",
    topic: "Science",
    body: "A spring tide can happen in November. According to NOAA, when Sun, Moon and Earth line up at new or full moon, the solar tide adds to the lunar one, bringing higher highs and lower lows. About a week later the Sun and Moon stand at right angles, part of the lunar tide is canceled, and milder neap tides follow. Each lunar month brings two sets of both. Imagine two people pushing a swing, first together and then out of step. That comparison is ours and loose. Alignment is also only one factor; the Moon's changing distance matters as well.",
    prompt: "What would a full moon lead you to expect about the tidal range?",
  },
  {
    id: "discovery-a-tides-coast-shape",
    title: "Coastlines rewrite the tide",
    topic: "Science",
    body: "The classroom picture of two bulges suggests two equal high tides for everyone. NOAA's tutorial says continents block that tidy motion, so ocean basins develop their own patterns. Many Gulf of Mexico shores get one high and one low a day, while the U.S. West Coast tends toward two highs of unequal height. Shape matters too: the funnel of Canada's Bay of Fundy builds tides beyond 15 meters, yet some inland bays with ocean inlets are classed as non-tidal. A general model explains the driver, not your beach. For one shoreline, local measurements beat the diagram.",
    prompt: "What might make two harbors on one ocean have different tides?",
  },
  {
    id: "discovery-a-tides-weather",
    title: "Wind and pressure can move the waterline",
    topic: "Science",
    body: "A tide table follows the astronomy, but the sea also answers to the weather. NOAA notes that strong offshore wind can push water away and exaggerate a low tide, while onshore wind can pile it up enough to nearly erase one. High pressure can depress sea level, and low pressure often comes with water well above prediction. So a family arriving at the listed low hour during an onshore gale might find no exposed sand; that scene is our example. The table was not necessarily wrong about its part. Check current official forecasts and warnings before going near the water.",
    prompt:
      "What could make observed water differ from a correct tide prediction?",
  },
  {
    id: "discovery-a-water-sponge",
    title: "Most groundwater is not an underground river",
    topic: "Science",
    body: "Picture water underground and you may imagine a dark river rushing through a tunnel. The U.S. Geological Survey calls that mostly a myth. Some caverns, lava tubes and horizontal springs do carry water, but the vast majority fills small spaces between soil and rock particles, more like water in a sponge. A hole dug in beach sand shows it: water seeps in from the surrounding grains. Below some depth, those spaces are completely filled. The sponge comparison has a limit, since rock and gravel do not usually squeeze and spring back the way a kitchen sponge does.",
    prompt: "What does a filling hole at the beach show about stored water?",
  },
  {
    id: "discovery-a-water-pores",
    title: "Holding water and passing it are different talents",
    topic: "Science",
    body: "Two properties decide how water behaves in rock. Porosity is how much open space the material contains; permeability is how easily water can move through it. The USGS uses both to explain groundwater's path, and describes permeable material as having spaces that are plentiful, large enough and connected. Compare a closed stack of sealed jars with a pile of marbles. Both hold plenty of empty room, but only one lets a poured drink trickle through. The jars are our exaggeration. Real deposits fall between extremes, so a glance at one sample cannot tell you what a well will yield.",
    prompt:
      "How could a material have much open space yet transmit little water?",
  },
  {
    id: "discovery-a-water-clock",
    title: "Groundwater keeps many clocks at once",
    topic: "Science",
    body: "Rain that soaks in today may resurface on very different schedules. The USGS says groundwater can travel significant distances within days where rock lets it move freely, yet water that sinks into deep aquifers may need thousands of years to return. One aquifer page contrasts several meters in a day with a few centimeters in a century. So the statement that a storm refilled the ground needs a follow-up: which layer? A shallow stream bank and a deep aquifer keep different calendars. These ranges illustrate contrast. They do not tell you the age or recharge rate of water beneath one address.",
    prompt: "What would you ask before saying a wet month refilled an aquifer?",
  },
  {
    id: "discovery-a-water-artesian",
    title: "Artesian means pressure, not purity",
    topic: "Science",
    body: "An artesian label sounds like a promise about quality, but the word describes plumbing. The USGS explains that a confined aquifer sits between layers that water crosses poorly, and the trapped water may be under pressure. Drill in and it can rise, sometimes above the land surface. An unconfined well needs a pump to lift its water instead. The agency says artesian water is not otherwise really different from other well water. When you read such a label, ask what it measures. Not every confined aquifer flows on its own, and neither word tells you what is dissolved in the water.",
    prompt: "What does the word artesian leave unsaid about a bottle of water?",
  },
  {
    id: "discovery-a-water-pumping",
    title: "A well can lower its neighbor's water",
    topic: "Science",
    body: "A well does not draw from a private tank. Pumping lowers water levels most sharply nearby, forming what hydrologists call a cone of depression, and the USGS warns that heavy pumping can dry up a neighboring well sharing the aquifer. Think of two straws in one thick milkshake, where the first strong sip leaves a dent around it. That picture is ours and simplifies a slow, uneven process. If withdrawal outpaces replenishment, the water table can fall. How far and how long depends on local geology, recharge and pumping, so nearby wells will not always affect each other noticeably.",
    prompt: "Why might one household's pumping become a neighbor's concern?",
  },
  {
    id: "discovery-a-plates-echo",
    title: "Echoes revealed a rugged ocean floor",
    topic: "History",
    body: "Before the nineteenth century, most people pictured the deep seafloor as flat and featureless. Line soundings began to complicate that view, and Matthew Maury's 1855 chart hinted at mountains in the central Atlantic. After World War I, echo sounders timed a ping's trip to the bottom and back, turning scattered depths into profiles of a continuous, rugged ridge. The USGS history shows a better instrument changing which questions could be asked. As an everyday parallel, streetlights do not create potholes; they let you see them. A clear map of mountains, however, did not yet explain how they formed.",
    prompt:
      "What could echo sounding show that scattered soundings left unclear?",
  },
  {
    id: "discovery-a-plates-thin-sediment",
    title: "A missing pile of mud asked a big question",
    topic: "History",
    body: "In 1947, seismologists aboard the research ship Atlantis found much less sediment on the Atlantic floor than expected. Scientists then believed the oceans had existed for at least four billion years, so debris should have built a very thick layer. The thin one was a puzzle. One way to picture it is moving into a supposedly ancient attic and finding a week's dust: perhaps the attic is old but its floor was replaced. That analogy is ours, with hindsight added. Thin sediment alone did not prove seafloor spreading. It exposed a poor fit between an assumption and an observation.",
    prompt: "Which assumption made the thin layer of sediment surprising?",
  },
  {
    id: "discovery-a-plates-stripes",
    title: "Cooling rock kept a magnetic diary",
    topic: "History",
    body: "Magnetite grains can line up with Earth's magnetic field, and when volcanic rock cools, that direction is locked in. In the 1950s, surveys using magnetometers adapted from wartime submarine hunters began to reveal alternating bands of normal and reversed polarity beside mid-ocean ridges. If new crust forms at a ridge and moves outward on both sides, each side can carry a matching record of past field reversals. The USGS compares the result to a tape recording. Our caution is that stripes show order and polarity; turning a band into an age needs dated rocks or a reversal timeline as well.",
    prompt:
      "Why would stripes match on opposite sides of a ridge that makes new crust?",
  },
  {
    id: "discovery-a-plates-recycling",
    title: "New crust need not make a bigger Earth",
    topic: "History",
    body: "If ridges keep making ocean floor, must the planet swell? Some scientists proposed an expanding Earth, but the USGS account says they lacked a convincing mechanism. Harry Hess reasoned that crust added in one place must be removed elsewhere. In his picture, seafloor moved outward like a conveyor belt and eventually sank into trenches, which also helped explain young ocean rocks and thin sediment. Balance is the transferable idea: before declaring a total has grown, look for the exit as well as the entrance. The conveyor belt is an analogy, not a claim that plates move as smooth, uniform machinery.",
    prompt:
      "What second process did Hess need alongside the making of new crust?",
  },
  {
    id: "discovery-a-plates-earthquakes",
    title: "A global network mapped restless edges",
    topic: "History",
    body: "By the late 1920s, seismologists were spotting sloping earthquake zones beside ocean trenches, later named for Kiyoo Wadati and Hugo Benioff. A global network sharpened the map in the 1960s. The USGS's detailed network history describes research prompted by nuclear-test-ban discussions, rather than a system intended for test surveillance. Accurately timed and calibrated records let scientists locate earthquakes more precisely. The concentrations helped evaluate where Hess expected crust to form and sink. Our lesson is that better measurements can test an older hypothesis. A zone map describes where earthquakes cluster, but does not predict the date of the next one.",
    prompt:
      "How can better global measurements put an older hypothesis to the test?",
  },
  {
    id: "discovery-a-climate-closet",
    title: "Climate fills the closet; weather picks the coat",
    topic: "Science",
    body: "NOAA's NCEI offers a handy picture: weather tells you what to wear today, while climate tells you which kinds of clothes to own. Weather is the atmosphere's short-term behavior in a place. Climate describes what that behavior is like there over a long period. A traveler packing months ahead might use climate to bring a raincoat, then check a forecast on arrival to decide whether to carry it. The two answer different planning questions. Our caution is that a closet chosen from typical conditions can still leave you unprepared, because typical is not the same as certain.",
    prompt:
      "Which of your next decisions needs a forecast, and which needs a longer record?",
  },
  {
    id: "discovery-a-climate-normals",
    title: "Normal is a thirty-year yardstick",
    topic: "Science",
    body: "When a forecaster says today is five degrees above normal, normal has a technical meaning. U.S. Climate Normals are averages and other statistics calculated over a uniform thirty-year period; the edition described here covers 1991 to 2020 and is updated each decade. Think of a ruler, NOAA's own comparison, laid beside today's temperature. A reading away from the mark is not automatically strange or dangerous, because ordinary days vary around an average. Nor is the yardstick timeless. Before comparing two departures from normal, check that both use the same place, variable and reference period, or the numbers may not match.",
    prompt:
      "What would you check before comparing two reports of above normal?",
  },
  {
    id: "discovery-a-climate-records",
    title: "Extremes belong in the climate record too",
    topic: "Science",
    body: "It is easy to hear climate and think only of an average. NOAA's ocean facts page adds that the climate record also includes extreme values, such as record high temperatures or rainfall. Consider two invented towns with the same yearly mean: one stays mild, the other swings from bitter winters to fierce summers. A single average hides a difference you would feel at once. Use an average for the center, then ask about spread and extremes. A record is limited by its history as well; the highest value observed at one station is not a ceiling on what could happen.",
    prompt: "What would a yearly average fail to tell you about a town?",
  },
  {
    id: "discovery-a-climate-stations",
    title: "A moved thermometer can mimic a changing climate",
    topic: "Science",
    body: "A long temperature record may contain changes in the measuring, not just the air. Stations move and instruments are replaced, and either can introduce an artificial jump. NCEI explains that it adjusts station temperatures for such breaks, and warns that its published 1981–2010 and 1991–2020 station normals are not a reliable like-for-like comparison because the data handling differed. Suppose a thermometer moves from a paved lot to a shaded field; that cooler reading is our illustration. Adjustment does not mean inventing a trend. It calls for documented methods, and raw numbers alone can also mislead.",
    prompt:
      "Besides the weather, what could create a sudden step in a station's record?",
  },
  {
    id: "discovery-a-climate-scales",
    title: "A global average is nobody's local forecast",
    topic: "Science",
    body: "Climate can describe a valley, a region or a whole planet, so it helps to ask which one is meant. NCEI describes global climate as a planet-wide picture with regional differences averaged together. That summary can be useful while telling you little about one street. Imagine a class average rising although one student's score falls; both statements can be true, and the example is ours. A cold week in your town therefore does not by itself cancel a global trend, and a global trend does not say your town will be warm on Friday. Match the evidence to the scale.",
    prompt:
      "When you next hear a climate claim, what place and time span does it cover?",
  },
];

export const releaseAStories: readonly Story[] = [
  {
    id: "story-release-a-seasons",
    title: "What Causes the Seasons?",
    subtitle: "Tilt, slanted light and the calendars we draw around them",
    author: "NASA Space Place",
    kind: "article",
    sourceUrl: spacePlace,
    topic: "Science",
    accent: "#7A4A12",
    ideaIds: [
      "discovery-a-seasons-distance",
      "discovery-a-seasons-steady-axis",
      "discovery-a-seasons-flashlight",
      "discovery-a-seasons-equinox",
      "discovery-a-seasons-two-calendars",
    ],
    summary:
      "Test the distance explanation, follow a steady tilt around the Sun, and see why equinoxes and season start dates are less tidy than they look.",
  },
  {
    id: "story-release-a-tides",
    title: "Tides and Water Levels",
    subtitle: "From the Moon's pull to the waterline at one particular beach",
    author: "NOAA National Ocean Service",
    kind: "article",
    sourceUrl: `${tides}/tides01_intro.html`,
    topic: "Science",
    accent: "#1B5568",
    ideaIds: [
      "discovery-a-tides-distance",
      "discovery-a-tides-lunar-day",
      "discovery-a-tides-spring-neap",
      "discovery-a-tides-coast-shape",
      "discovery-a-tides-weather",
    ],
    summary:
      "Learn why the Moon leads, why tides run late each day, and how coastlines and weather complicate the simple picture.",
  },
  {
    id: "story-release-a-groundwater",
    title: "Groundwater Flow and the Water Cycle",
    subtitle: "The slow, hidden part of the water cycle beneath your feet",
    author: "USGS Water Science School",
    kind: "article",
    sourceUrl: groundwater,
    topic: "Science",
    accent: "#2F5D46",
    ideaIds: [
      "discovery-a-water-sponge",
      "discovery-a-water-pores",
      "discovery-a-water-clock",
      "discovery-a-water-artesian",
      "discovery-a-water-pumping",
    ],
    summary:
      "Replace underground rivers with wet pore spaces, then explore flow, pressure, waiting times and the reach of a pumping well.",
  },
  {
    id: "story-release-a-plate-tectonics",
    title: "This Dynamic Earth: Developing the Theory",
    subtitle: "How several lines of evidence revived a dismissed idea",
    author: "W. Jacquelyne Kious and Robert I. Tilling, USGS",
    kind: "article",
    sourceUrl: developing,
    topic: "History",
    accent: "#7B3B32",
    ideaIds: [
      "discovery-a-plates-echo",
      "discovery-a-plates-thin-sediment",
      "discovery-a-plates-stripes",
      "discovery-a-plates-recycling",
      "discovery-a-plates-earthquakes",
    ],
    summary:
      "Follow echoes, thin sediment, magnetic stripes and earthquake maps as they help build the case for plate tectonics.",
  },
  {
    id: "story-release-a-weather-climate",
    title: "What's the Difference Between Weather and Climate?",
    subtitle: "Choosing the right time span, place and yardstick",
    author: "NOAA National Centers for Environmental Information",
    kind: "article",
    sourceUrl: weatherClimate,
    topic: "Science",
    accent: "#3F4F7D",
    ideaIds: [
      "discovery-a-climate-closet",
      "discovery-a-climate-normals",
      "discovery-a-climate-records",
      "discovery-a-climate-stations",
      "discovery-a-climate-scales",
    ],
    summary:
      "Separate daily weather from long records, read normals and extremes carefully, and match each claim to its scale.",
  },
];

function authored(
  slug: string,
  takeaway: string,
  prompt: string,
  labels: readonly [string, string, string],
  correctOptionId: "a" | "b" | "c",
  explanation: string,
  sourceLabel: string,
  sourceUrl: string,
): ComprehensionCheck {
  return {
    id: `check-a-${slug}`,
    ideaId: `discovery-a-${slug}`,
    takeaway,
    prompt,
    options: [
      { id: "a", label: labels[0] },
      { id: "b", label: labels[1] },
      { id: "c", label: labels[2] },
    ],
    correctOptionId,
    explanation,
    sourceLabel,
    sourceUrl,
  };
}

const spacePlaceLabel = "NASA Space Place, What Causes the Seasons?";
const nwsLabel = "NOAA National Weather Service, Why Do We Have Seasons?";
const tidesLabel = "NOAA National Ocean Service, Tides and Water Levels";
const groundwaterLabel =
  "USGS Water Science School, Groundwater Flow and the Water Cycle";
const aquiferLabel = "USGS Water Science School, Aquifers and Groundwater";
const platesLabel = "Kious and Tilling, This Dynamic Earth (USGS, 1996)";
const climateLabel =
  "NOAA NCEI, What's the Difference Between Weather and Climate?";
const normalsLabel = "NOAA NCEI, U.S. Climate Normals";

export const releaseAChecks: readonly ComprehensionCheck[] = [
  authored(
    "seasons-distance",
    "Distance from the Sun is not the cause of Earth's seasons; January is our closest month.",
    "Which observation most directly challenges a distance-only explanation of seasons?",
    [
      "Earth's path around the Sun is not a perfect circle.",
      "The two hemispheres have opposite seasons at one time.",
      "Earth turns once each day, so every place gets night.",
    ],
    "b",
    "The hemispheres share nearly the same distance from the Sun yet have opposite seasons. A lopsided orbit is real, but its distance change is not what causes them.",
    spacePlaceLabel,
    spacePlace,
  ),
  authored(
    "seasons-steady-axis",
    "Within a year the tilted axis keeps its direction, while Earth's place in the orbit changes.",
    "Why does the North Pole lean sunward in June but not in December?",
    [
      "Earth has moved to the other side of its orbit.",
      "Earth's axis has rocked over to the opposite side.",
      "Earth's tilt has temporarily disappeared for the winter.",
    ],
    "a",
    "The axis keeps pointing the same way. Halfway around the orbit, that unchanged direction leans away from the Sun rather than toward it.",
    spacePlaceLabel,
    spacePlace,
  ),
  authored(
    "seasons-flashlight",
    "Light striking at a slant spreads over more area, so each patch receives less.",
    "In the flashlight demonstration, why is the tilted paper lit less brightly at each point?",
    [
      "The flashlight gives out less light once the paper is tilted.",
      "The paper ends up much farther from the flashlight bulb.",
      "The same amount of light is spread across a larger area of paper.",
    ],
    "c",
    "Tilting turns the circle into a larger ellipse while total light stays the same. The demonstration isolates angle and leaves out clouds, oceans and day length.",
    nwsLabel,
    nwsSeasons,
  ),
  authored(
    "seasons-equinox",
    "The Sun's width and atmospheric bending keep equinox daylight from being exactly twelve hours.",
    "What helps make equinox daylight longer than twelve hours at many places?",
    [
      "Air bends sunlight, so the Sun is visible from below the horizon.",
      "Earth turns more slowly on the two equinox dates than on other days.",
      "Earth reaches its closest point to the Sun on each equinox.",
    ],
    "a",
    "Refraction raises the Sun's apparent position, and sunrise and sunset are measured from opposite edges of its disk. The date of equal day and night varies with latitude.",
    nwsLabel,
    nwsSeasons,
  ),
  authored(
    "seasons-two-calendars",
    "Meteorological seasons use whole months, making records easier to compare than shifting astronomical dates.",
    "Why do climatologists use three-month meteorological seasons?",
    [
      "They mark the solstices and equinoxes with greater precision.",
      "They make seasonal statistics easier to compare between years.",
      "They guarantee that cold weather arrives on the first day of winter.",
    ],
    "b",
    "Whole-month seasons vary less in length and line up with monthly records. They are not solstice measurements or a promise about local weather.",
    "NOAA NCEI, Meteorological Versus Astronomical Seasons",
    nceiSeasons,
  ),
  authored(
    "tides-distance",
    "Tide-generating force falls quickly with distance, so the nearer Moon outweighs the more massive Sun.",
    "Why is the Sun's tidal effect smaller than the Moon's despite its greater mass?",
    [
      "The Sun's overall gravity cannot act on Earth's oceans.",
      "The Sun is hot, and heat cancels part of its tidal pull.",
      "Tidal force weakens steeply with distance from the source.",
    ],
    "c",
    "Tide-generating force varies inversely with the cube of distance. At about 390 times the Moon's distance, the Sun's tidal effect is roughly half the Moon's.",
    `${tidesLabel}: What Causes Tides?`,
    `${tides}/tides02_cause.html`,
  ),
  authored(
    "tides-lunar-day",
    "A lunar day lasts about 24 hours 50 minutes because the Moon moves while Earth turns.",
    "Why does a lunar day last longer than a 24-hour solar day?",
    [
      "Friction at the coast holds back each tide by fifty minutes.",
      "Earth must turn a little farther to catch up with the moving Moon.",
      "The Moon travels opposite to the direction of Earth's spin.",
    ],
    "b",
    "The Moon moves around Earth in the same direction Earth rotates, so a place needs about fifty extra minutes to face it again. Local tide times still need local predictions.",
    `${tidesLabel}: The Lunar Day`,
    `${tides}/tides05_lunarday.html`,
  ),
  authored(
    "tides-spring-neap",
    "Aligned Sun and Moon bring spring tides; a right angle between them brings neap tides.",
    "When does the solar tide add most directly to the lunar tide?",
    [
      "Around new and full moon",
      "Only in March, April and May",
      "When Sun and Moon are at right angles",
    ],
    "a",
    "At new and full moon the three bodies align and spring tides occur. At right angles, the solar tide partly cancels the lunar tide. The name has nothing to do with the season.",
    `${tidesLabel}: Tidal Variations`,
    `${tides}/tides06_variations.html`,
  ),
  authored(
    "tides-coast-shape",
    "Continents and coastal shapes produce different tidal patterns and heights.",
    "Why is it unsafe to assume that every shore has two equal high tides a day?",
    [
      "The Moon's gravity reaches only the coasts that face it.",
      "Tides occur only where a bay is shaped like a funnel.",
      "Land interrupts the simple motion and changes local patterns.",
    ],
    "c",
    "Continents block the idealized movement of bulges, and bays can amplify or weaken tides. Many Gulf of Mexico shores have only one high and one low each day.",
    `${tidesLabel}: Types and Causes of Tidal Cycles`,
    `${tides}/tides07_cycles.html`,
  ),
  authored(
    "tides-weather",
    "Wind and air pressure can move actual water levels away from tide predictions.",
    "A strong onshore wind blows during a predicted low tide. What might happen?",
    [
      "Less of the shore is exposed than predicted.",
      "The low tide must be lower than was predicted.",
      "Nothing changes, since only gravity moves the sea.",
    ],
    "a",
    "Onshore wind can pile water against the coast and almost remove a low tide exposure. Offshore wind can do the reverse, so current forecasts matter.",
    `${tidesLabel}: What Affects Tides in Addition to the Sun and Moon?`,
    `${tides}/tides08_othereffects.html`,
  ),
  authored(
    "water-sponge",
    "Most groundwater sits in spaces between soil and rock particles, not in flowing caverns.",
    "Where is the vast majority of underground water found?",
    [
      "In the spaces among soil and rock particles",
      "In open caverns that act as underground rivers",
      "In sealed pools that have no link to the surface",
    ],
    "a",
    "Caves and tubes can carry water, but they are the exception. Most groundwater occupies spaces in soil and rock, which is why a sponge is the useful comparison.",
    groundwaterLabel,
    groundwater,
  ),
  authored(
    "water-pores",
    "Porosity describes open space; permeability describes how easily water moves through it.",
    "A rock has many open spaces, but they barely connect. Which description fits best?",
    [
      "High permeability, whatever its porosity",
      "Low porosity, because little water flows",
      "Considerable porosity but low permeability",
    ],
    "c",
    "Open space makes a rock porous. Water also needs connected spaces of sufficient size to move easily, so storage and transmission are separate questions.",
    aquiferLabel,
    aquifers,
  ),
  authored(
    "water-clock",
    "Groundwater may move over days or stay underground for thousands of years.",
    "What does a wide range of groundwater travel times tell us?",
    [
      "Deep groundwater must be permanently motionless.",
      "Travel time depends on the material and path below.",
      "Any heavy storm refills shallow and deep layers alike.",
    ],
    "b",
    "Speed and direction depend on underground materials, so some water moves freely within days while deep water may take thousands of years. General ranges cannot date one well.",
    groundwaterLabel,
    groundwater,
  ),
  authored(
    "water-artesian",
    "Artesian describes water under pressure in a confined aquifer, not a grade of purity.",
    "What does calling a well artesian tell you?",
    [
      "Its water has been tested as purer than other well water.",
      "Confined pressure makes water rise within it.",
      "Its water comes from a fast underground river.",
    ],
    "b",
    "Pressure in a confined aquifer can raise water in a well. The label does not report dissolved substances, and not every confined aquifer flows unaided.",
    groundwaterLabel,
    groundwater,
  ),
  authored(
    "water-pumping",
    "Pumping can lower the surrounding water table and affect wells that share an aquifer.",
    "How can one well affect another?",
    [
      "By turning a confined aquifer into an unconfined one",
      "By making rainfall skip the ground above the other well",
      "By lowering water levels in an aquifer that both share",
    ],
    "c",
    "Pumping creates a cone of depression, and a shared aquifer can carry that effect to a neighbor. The size depends on geology, recharge and pumping, so it is not inevitable.",
    aquiferLabel,
    aquifers,
  ),
  authored(
    "plates-echo",
    "Echo sounding turned scattered depth hints into evidence of a continuous, rugged ridge.",
    "What did echo sounding contribute after World War I?",
    [
      "Direct dates for rocks found across the deep seafloor",
      "Profiles showing a rugged and continuous underwater ridge",
      "A complete explanation of why the ridges had formed",
    ],
    "b",
    "Timing returning sound showed the roughness and continuity of the submarine mountains. Describing that shape was not the same as dating rocks or explaining the ridges.",
    platesLabel,
    developing,
  ),
  authored(
    "plates-thin-sediment",
    "Unexpectedly thin Atlantic sediment clashed with the belief that ocean floors were billions of years old.",
    "Why did thin sediment puzzle scientists in 1947?",
    [
      "An ancient ocean floor should have gathered far more.",
      "Seismology had shown that sediment never settles at sea.",
      "Seafloor spreading, already accepted, predicted thick mud.",
    ],
    "a",
    "If the floor were as old as the oceans were thought to be, a thick layer should have accumulated. Thin sediment raised the question but did not settle the mechanism.",
    platesLabel,
    developing,
  ),
  authored(
    "plates-stripes",
    "Cooling rock locked in magnetic direction, leaving matching bands beside ridges.",
    "What best explains similar magnetic bands on both sides of a spreading ridge?",
    [
      "Compass needles on survey ships changed the rock below.",
      "Every band formed at once while the field was pointing north.",
      "New crust recorded the field, then moved away in both directions.",
    ],
    "c",
    "Crust forming at the crest records the magnetic field as it cools, and spreading carries rock outward on each side. Dating a band needs additional evidence.",
    platesLabel,
    developing,
  ),
  authored(
    "plates-recycling",
    "Crust created at ridges can be balanced by crust that sinks at trenches.",
    "How did Hess reconcile new seafloor with an Earth that was not growing?",
    [
      "He argued old crust descends at ocean trenches.",
      "He argued that ridges stop making crust once they are wide.",
      "He argued that continents shrink as fast as the seafloor grows.",
    ],
    "a",
    "Hess paired creation at ridges with removal at trenches. The conveyor-belt comparison conveys that balance but is not a literal, uniform machine.",
    platesLabel,
    developing,
  ),
  authored(
    "plates-earthquakes",
    "Better earthquake maps helped confirm where seafloor forms and sinks.",
    "How did the seismograph network of the 1960s support seafloor spreading?",
    [
      "It let scientists predict the date of the next quake.",
      "It mapped earthquake zones found near ridges and trenches.",
      "It showed that nuclear tests had created the ocean trenches.",
    ],
    "b",
    "Accurately timed and calibrated records sharpened earthquake-location maps. Those patterns helped evaluate seafloor spreading; a location map does not forecast quake dates.",
    `${platesLabel}; Peterson and Hutt, World-Wide Standardized Seismograph Network: A Data Users Guide (2014), Background`,
    "https://pubs.usgs.gov/of/2014/1218/pdf/ofr2014-1218.pdf",
  ),
  authored(
    "climate-closet",
    "Weather guides today's choice; climate describes the conditions to plan for over time.",
    "Which choice relies mainly on climate rather than a weather forecast?",
    [
      "Deciding whether to carry an umbrella this afternoon",
      "Moving a picnic because a storm is due tomorrow",
      "Choosing a year-round wardrobe before moving away",
    ],
    "c",
    "Climate summarizes what a place is like over a long period, which suits long-range planning. Today's umbrella and tomorrow's picnic are weather questions.",
    climateLabel,
    weatherClimate,
  ),
  authored(
    "climate-normals",
    "A climate normal is a thirty-year reference, not a promise about today's weather.",
    "A day is warmer than its 1991–2020 normal. What follows from that fact alone?",
    [
      "It differs from a thirty-year reference average.",
      "It broke the station's record for that calendar date.",
      "It shows the thirty-year average was worked out wrongly.",
    ],
    "a",
    "Days vary around an average. A departure from normal compares a reading with its reference period; it does not by itself establish a record, a danger or an error.",
    normalsLabel,
    normals,
  ),
  authored(
    "climate-records",
    "Averages describe the center; climate records also include extremes.",
    "Two towns have the same yearly average temperature. What can you conclude?",
    [
      "They must have the same record highs and lows as well.",
      "Their seasonal swings and extremes could still differ widely.",
      "Their weather should match on most of the days in a typical year.",
    ],
    "b",
    "Very different distributions can share one average. The climate record includes extremes too, and an observed record is not a ceiling on future values.",
    "NOAA National Ocean Service, What is the difference between weather and climate?",
    oceanFacts,
  ),
  authored(
    "climate-stations",
    "Station moves and instrument changes can create jumps that careful records account for.",
    "Why might a temperature record be adjusted after a station moves?",
    [
      "To hide natural differences between one year and the next",
      "To make the record agree with whatever forecast was issued",
      "To separate a change in measuring from a real change in the air",
    ],
    "c",
    "A move can cause an artificial discontinuity. Documented adjustment aims to make observations comparable, and editions processed differently should not be compared carelessly.",
    normalsLabel,
    normals,
  ),
  authored(
    "climate-scales",
    "Global, regional and daily claims need evidence at the matching scale.",
    "A town has one cold week. What does that establish about global climate?",
    [
      "Very little on its own, since one place and week are too narrow.",
      "It shows that the average for the whole planet must have fallen.",
      "It means the global average no longer includes that region's weather.",
    ],
    "a",
    "Global climate averages regional differences and long spans. A local week can be cold without reversing that average, and the average is not a local forecast.",
    climateLabel,
    weatherClimate,
  ),
];
