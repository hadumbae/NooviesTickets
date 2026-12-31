import {Types} from "mongoose";
import type {
    ReservedSeatSnapshotSchemaFields
} from "@/domains/seatmaps/_models/seat-map-snapshot/ReservedSeatSnapshot.types.js";
import {SeatMapModel} from "@/domains/seatmaps/_models/seat-map/SeatMap.model";
import type {SeatMapSchemaFields} from "@/domains/seatmaps/_models/seat-map/SeatMap.types";
import {ReservedSeatSnapshotInputSchema} from "@/domains/seatmaps/_feat/validate-submit/ReservedSeatSnapshotInputSchema";
import {InconsistentDataError} from "@/shared/_errors/InconsistentDataError";
import {ReservedSeatSnapshotModel} from "@/domains/seatmaps/_models/seat-map-snapshot/ReservedSeatSnapshot.model.js";
import type {TheatreSeatSchemaFields} from "@/domains/theatre-seats/_models";
import {generateArraySchema} from "@noovies-tickets/common";

type SeatMapWithInfo = Omit<SeatMapSchemaFields, "seat"> & {
    seat: TheatreSeatSchemaFields;
};

export async function createReservedSeatSnapshot(
    seating: Types.ObjectId[] | null | undefined,
): Promise<ReservedSeatSnapshotSchemaFields[] | null> {
    if (!seating) return null;
    if (seating.length === 0) return [];

    const seatMaps = await SeatMapModel
        .find({_id: {$in: seating}})
        .populate(["seat"])
        .lean() as SeatMapWithInfo[];

    const snapshots: ReservedSeatSnapshotSchemaFields[] = seatMaps.map(seatMap => {
        const {_id, overridePrice, priceMultiplier, basePrice, seat} = seatMap;
        const {seatType, seatLabel, seatNumber, row} = seat;

        return {
            seatMap: _id,
            seatIdentifier: `${row}-${seatNumber}`,
            pricePaid: overridePrice ?? (basePrice * priceMultiplier),
            seatType,
            seatLabel,
        };
    });

    const {data, success, error} = generateArraySchema(ReservedSeatSnapshotInputSchema).safeParse(snapshots);

    if (!success) {
        throw new InconsistentDataError({
            modelName: ReservedSeatSnapshotModel.modelName,
            errors: error?.errors,
            message: "Failed to validate seat map data.",
        });
    }

    return data;
}
