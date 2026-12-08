import { AppError } from "../utils/AppError.js";

export const r:number = 6371;
export interface Coordinates {
    latitude:number,
    longitude:number
}

export function toRadians(
    degrees:number,
): number {
    const radians = degrees*(Math.PI/180);
    return radians;
}

export function isValidCoordinates(
    coordinates:Coordinates
):boolean {

    const isLatitudeValid = 
        Number.isFinite(coordinates.latitude) && coordinates.latitude <= 90 && coordinates.latitude >= -90;
    const isLongitudeValid = 
        Number.isFinite(coordinates.longitude) && coordinates.longitude <= 180 && coordinates.longitude >= -180;

    if (isLatitudeValid && isLongitudeValid) return true;
    return false;
}

export function haversineDistance(
    origin:Coordinates,
    destination:Coordinates
): number {

    if (!isValidCoordinates(origin) || !isValidCoordinates(destination)){
        throw new RangeError(
            "Coordinates Are Invalid"
        );
    }

    const lat1 = toRadians(origin.latitude);
    const lat2 = toRadians(destination.latitude);
    const deltaLat = lat2 - lat1;

    const long1 = toRadians(origin.longitude);
    const long2 = toRadians(destination.longitude);
    const deltaLong = long2 - long1;

    const a = (Math.sin(deltaLat/2))**2 + Math.cos(lat1) * Math.cos(lat2) * (Math.sin(deltaLong/2))**2;
    
    const clampedA = Math.max(0, Math.min(1, a));

    const c = 2 * Math.atan2(
        Math.sqrt(clampedA),
        Math.sqrt(1 - clampedA)
    );

    const d = r * c;

    return d;
        

}