import {
  changeRegion,
  currentRegion,
  REGIONS,
} from "../../lib/region";

const RegionPicker = () => (
  <label className="region-picker">
    <span>Steam prices for</span>

    <select
      className="discover-select"
      value={currentRegion.code}
      onChange={(e) => changeRegion(e.target.value)}
    >
      {REGIONS.map((region) => (
        <option key={region.code} value={region.code}>
          {region.name} ({region.currency})
        </option>
      ))}
    </select>
  </label>
);

export default RegionPicker;
