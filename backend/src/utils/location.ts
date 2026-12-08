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