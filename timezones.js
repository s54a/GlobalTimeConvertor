import moment from "moment-timezone";

export const TIMEZONES = [
  { name: "Baker Island", value: "-12", timeZoneString: "Pacific/Kwajalein" },
  { name: "Midway Atoll", value: "-11", timeZoneString: "Pacific/Midway" },
  { name: "Honolulu", value: "-10", timeZoneString: "Pacific/Honolulu" },
  { name: "Marquesas Islands", value: "-9.5", timeZoneString: "Pacific/Marquesas" },
  { name: "Anchorage", value: "-9", timeZoneString: "America/Anchorage" },
  { name: "Los Angeles", value: "-8", timeZoneString: "America/Los_Angeles" },
  { name: "Denver", value: "-7", timeZoneString: "America/Denver" },
  { name: "Chicago", value: "-6", timeZoneString: "America/Chicago" },
  { name: "New York", value: "-5", timeZoneString: "America/New_York" },
  { name: "Caracas", value: "-4.5", timeZoneString: "America/Caracas" },
  { name: "Santiago", value: "-4", timeZoneString: "America/Santiago" },
  { name: "St. John's", value: "-3.5", timeZoneString: "America/St_Johns" },
  { name: "Buenos Aires", value: "-3", timeZoneString: "America/Argentina/Buenos_Aires" },
  { name: "Fernando de Noronha", value: "-2", timeZoneString: "America/Noronha" },
  { name: "Azores", value: "-1", timeZoneString: "Atlantic/Azores" },
  { name: "London", value: "0", timeZoneString: "Europe/London" },
  { name: "Paris", value: "1", timeZoneString: "Europe/Paris" },
  { name: "Athens", value: "2", timeZoneString: "Europe/Athens" },
  { name: "Moscow", value: "3", timeZoneString: "Europe/Moscow" },
  { name: "Tehran", value: "3.5", timeZoneString: "Asia/Tehran" },
  { name: "Dubai", value: "4", timeZoneString: "Asia/Dubai" },
  { name: "Kabul", value: "4.5", timeZoneString: "Asia/Kabul" },
  { name: "Karachi", value: "5", timeZoneString: "Asia/Karachi" },
  { name: "India", value: "5.5", timeZoneString: "Asia/Kolkata" },
  { name: "Kathmandu", value: "5.75", timeZoneString: "Asia/Kathmandu" },
  { name: "Dhaka", value: "6", timeZoneString: "Asia/Dhaka" },
  { name: "Yangon", value: "6.5", timeZoneString: "Asia/Yangon" },
  { name: "Bangkok", value: "7", timeZoneString: "Asia/Bangkok" },
  { name: "Singapore", value: "8", timeZoneString: "Asia/Singapore" },
  { name: "Eucla", value: "8.75", timeZoneString: "Australia/Eucla" },
  { name: "Tokyo", value: "9", timeZoneString: "Asia/Tokyo" },
  { name: "Adelaide", value: "9.5", timeZoneString: "Australia/Adelaide" },
  { name: "Sydney", value: "10", timeZoneString: "Australia/Sydney" },
  { name: "Lord Howe Island", value: "10.5", timeZoneString: "Australia/Lord_Howe" },
  { name: "Vladivostok", value: "11", timeZoneString: "Asia/Vladivostok" },
  { name: "Auckland", value: "12", timeZoneString: "Pacific/Auckland" },
  { name: "Chatham Islands", value: "12.75", timeZoneString: "Pacific/Chatham" },
  { name: "Tongatapu", value: "13", timeZoneString: "Pacific/Tongatapu" },
  { name: "Kiritimati", value: "14", timeZoneString: "Pacific/Kiritimati" },
];

export function formatUtcOffset(timeZoneString) {
  return `UTC ${moment.tz(timeZoneString).format("Z")}`;
}

export function populateTimezoneSelect(selectElement, selectedTimeZoneString) {
  const fragment = document.createDocumentFragment();

  TIMEZONES.forEach(({ name, value, timeZoneString }) => {
    const option = document.createElement("option");
    option.value = value;
    option.dataset.timezone = timeZoneString;
    option.textContent = `${name} ${formatUtcOffset(timeZoneString)}`;
    if (timeZoneString === selectedTimeZoneString) {
      option.selected = true;
    }
    fragment.appendChild(option);
  });

  selectElement.replaceChildren(fragment);
}
