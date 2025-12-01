import fs from "node:fs/promises";
import Listr from "listr";
import isFileExists from "./utils/isFileExists.js";
import getWeatherData from "./api/getWeatherData.js";
import getCurrentLocation from "./api/getCurrentLocation.js";

const getCurrentLocationTasks = (mode) => [
  {
    title: "Get current location",
    task: async (context) => {
      const location = await getCurrentLocation(["lat", "lon"]);
      context.location = location;
      context.state.push([`Your coordinates latitude=${location.lat} and longitude=${location.lon}`, JSON.stringify(location)]);
    },
  },
  {
    title: "Get weather data",
    task: async (context) => {
      const { lat, lon } = context.location;
      const weatherData = await getWeatherData({ lat, lon, mode });
      context.state.push(["Weather data for coordinates", weatherData]);
    },
  },
];

const getTasksForCities = (cities, mode) => cities.map((city) => ({
  title: city,
  task: async (context) => {
    const weatherData = await getWeatherData({ city, mode });
    context.state.push([`Data for ${city}`, weatherData]);
  },
}));

const getTasksByCoordinates = (lat, lon, mode) => [{
  title: `Data by coordinates latitude=${lat} and longitude=${lon}`,
  task: async (context, task) => {
    const weatherData = await getWeatherData({ lat, lon, mode });
    context.state.push([task.title, weatherData]);
  },
}];

export default async (options) => {
  const {
    output,
    force,
    city = "",
    cities = [],
    lat = null,
    lon = null,
    mode,
    isCurrentLocation = false,
  } = options;

  console.log("Requesting data...");

  const preparedCities = cities.join(" ").split(",");
  const allCities = [...preparedCities, city]
    .map((currentCity) => currentCity.trim())
    .filter(Boolean);

  let allTasks = [];
  if (allCities.length) {
    allTasks = getTasksForCities(allCities, mode);
  } else if (isCurrentLocation) {
    allTasks = getCurrentLocationTasks(mode);
  } else {
    allTasks = getTasksByCoordinates(lat, lon, mode);
  }

  const tasks = new Listr(allTasks);
  const { state } = await tasks.run({ state: [] });

  const renderedData = state.map(([title, data]) => `${title}:\n${data}`).join("\n");

  if (!output) {
    return console.log(renderedData);
  }

  if (await isFileExists(output) && !force) {
    throw new Error(`File ${output} already exists`);
  }

  await fs.writeFile(output, renderedData);

  return true;
};
