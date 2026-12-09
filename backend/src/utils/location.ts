import { Coordinates, isValidCoordinates } from "../algorithms/haversine.js";


export function approximateCoordinates(
    coordinates:Coordinates
):Coordinates {

    if(!isValidCoordinates(coordinates)){
        throw new RangeError(
            "Coordinates are invalid"
        )
    }

    const latitude =  Number((coordinates.latitude).toFixed(2));
    const longitude = Number((coordinates.longitude).toFixed(2));

    const location = {latitude,longitude}

    return location;       
    
}

export function getDistanceBand(
  distanceMeters: number
): string {
  if (
    !Number.isFinite(distanceMeters) ||
    distanceMeters < 0
  ) {
    throw new RangeError("Invalid distance");
  }

  if (distanceMeters < 2000) return "UNDER_2_KM";
  if (distanceMeters < 5000) return "2_TO_5_KM";
  if (distanceMeters < 10000) return "5_TO_10_KM";
  if (distanceMeters < 20000) return "10_TO_20_KM";
  if (distanceMeters < 50000) return "20_TO_50_KM";

  return "50_PLUS_KM";
}