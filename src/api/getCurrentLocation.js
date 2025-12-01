import PATHS from "./paths.js";

const getCurrentLocation = async (fields) => {
  const url = new URL(PATHS.IP_API);

  const searchParams = new URLSearchParams();
  searchParams.append("fields", fields.map((field) => field.toString()).join(","));
  url.search = searchParams.toString();

  const response = await fetch(url);
  return response.json();
};

export default getCurrentLocation;
