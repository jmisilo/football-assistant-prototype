import { CarDbService } from "@skp/db";
import { CarMaterialSchema, CarNoteSchema, CarSchema } from "@skp/schemas";
import { ORPCError } from "@orpc/server";
import { RouterService } from "../procedures";
import { FileStorageService } from "@/services/file-storage-service";

const DEFAULT_PER_PAGE = 3;

export class CarsRouter extends RouterService {
  static readonly routes = {
    identify: this.organizationContractWithPermission({
      car: ["create", "update"],
    }).cars.identify.handler(async ({ input, context }) => {
      const existingCar = await CarDbService.getCarByRegistrationNumber({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      if (!existingCar) {
        const car = await CarDbService.createCar({
          ...input,
          organizationId: context.organization.id,
          mileageValue: input.mileage.value,
          mileageUnit: input.mileage.unit,
          createdBy: context.user.id,
          updatedBy: context.user.id,
        });

        return {
          car: CarSchema.parse(car),
          result: "created" as const,
        };
      }

      if (existingCar.source === "aztec") {
        const car = await CarDbService.updateCarMileage({
          id: existingCar.id,
          mileageValue: input.mileage.value,
          mileageUnit: input.mileage.unit,
          updatedBy: context.user.id,
        });

        return {
          car: CarSchema.parse(car),
          result: "found" as const,
        };
      }

      const car = await CarDbService.updateCar({
        ...input,
        id: existingCar.id,
        mileageValue: input.mileage.value,
        mileageUnit: input.mileage.unit,
        updatedBy: context.user.id,
      });

      return {
        car: CarSchema.parse(car),
        result: "updated" as const,
      };
    }),
    updateDetails: this.organizationContractWithPermission({
      car: ["update"],
    }).cars.updateDetails.handler(async ({ input, context }) => {
      const existingCar = await CarDbService.getCarById({
        organizationId: context.organization.id,
        id: input.id,
      });

      if (!existingCar) {
        throw new ORPCError("NOT_FOUND", {
          message: "Nie znaleziono pojazdu.",
        });
      }

      const car = await CarDbService.updateCarDetails({
        id: input.id,
        organizationId: context.organization.id,
        vin: input.vin,
        make: input.make,
        model: input.model,
        productionYear: input.productionYear,
        firstRegistrationYear: input.firstRegistrationYear,
        mileageValue: input.mileage.value,
        mileageUnit: input.mileage.unit,
        phoneNumber: input.phoneNumber,
        source: "manual",
        updatedBy: context.user.id,
      });

      return CarSchema.parse(car);
    }),
    getCar: this.organizationContract.cars.getCar.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      return CarSchema.parse(car);
    }),
    getCars: this.organizationContract.cars.getCars.handler(async ({ input, context }) => {
      const page = input.page ?? 1;
      const perPage = input.perPage ?? DEFAULT_PER_PAGE;
      const [items, totalItems] = await Promise.all([
        CarDbService.getCars({
          organizationId: context.organization.id,
          search: input.search,
          sort: input.sort,
          ...CarDbService.composePaginationParams({ perPage, page }),
        }),
        CarDbService.countCars({
          organizationId: context.organization.id,
          search: input.search,
        }),
      ]);

      return {
        items: items.map((item) => CarSchema.parse(item)),
        pagination: CarDbService.composePagination({ page, perPage, totalItems }),
      };
    }),
    getNotes: this.organizationContract.cars.getNotes.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });
      const page = input.page ?? 1;
      const perPage = input.perPage ?? DEFAULT_PER_PAGE;
      const [items, totalItems] = await Promise.all([
        CarDbService.getCarNotes({
          organizationId: context.organization.id,
          carId: car.id,
          ...CarDbService.composePaginationParams({ perPage, page }),
        }),
        CarDbService.countCarNotes({
          organizationId: context.organization.id,
          carId: car.id,
        }),
      ]);

      return {
        items: items.map((item) => CarNoteSchema.parse(item)),
        pagination: CarDbService.composePagination({ page, perPage, totalItems }),
      };
    }),

    getMaterials: this.organizationContract.cars.getMaterials.handler(
      async ({ input, context }) => {
        const car = await _getCarOrThrow({
          organizationId: context.organization.id,
          registrationNumber: input.registrationNumber,
        });
        const page = input.page ?? 1;
        const perPage = input.perPage ?? DEFAULT_PER_PAGE;
        const [items, totalItems] = await Promise.all([
          CarDbService.getCarMaterials({
            organizationId: context.organization.id,
            carId: car.id,
            ...CarDbService.composePaginationParams({ perPage, page }),
          }),
          CarDbService.countCarMaterials({
            organizationId: context.organization.id,
            carId: car.id,
          }),
        ]);

        return {
          items: items.map((item) => CarMaterialSchema.parse(item)),
          pagination: CarDbService.composePagination({ page, perPage, totalItems }),
        };
      },
    ),

    getPreviousMaterialsSummary: this.organizationContract.cars.getPreviousMaterialsSummary.handler(
      async ({ input, context }) => {
        const car = await _getCarOrThrow({
          organizationId: context.organization.id,
          registrationNumber: input.registrationNumber,
        });

        const years = input.years ?? 3;

        const since = new Date();
        since.setFullYear(since.getFullYear() - years);

        const [notesCount, materialsCount] = await Promise.all([
          CarDbService.countRecentCarNotes({
            organizationId: context.organization.id,
            carId: car.id,
            since,
          }),
          CarDbService.countRecentCarMaterials({
            organizationId: context.organization.id,
            carId: car.id,
            since,
          }),
        ]);

        return {
          years,
          notesCount,
          materialsCount,
        };
      },
    ),
    generateMaterialUploadUrl: this.organizationContractWithPermission({
      materials: ["create"],
    }).cars.generateMaterialUploadUrl.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      return FileStorageService.createPresignedUploadUrl({
        contentLength: input.fileSize,
        contentType: input.contentType,
        directory: _getCarMaterialDirectory({
          carId: car.id,
          organizationId: context.organization.id,
        }),
        fileName: input.fileName,
      });
    }),
    createMaterial: this.organizationContractWithPermission({
      materials: ["create"],
    }).cars.createMaterial.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });
      const objectKeyPrefix = _getCarMaterialObjectKeyPrefix({
        carId: car.id,
        organizationId: context.organization.id,
      });

      if (!input.objectKey.startsWith(objectKeyPrefix)) {
        throw new ORPCError("BAD_REQUEST", {
          message: "Nieprawidłowy klucz materiału.",
        });
      }

      const material = await CarDbService.createCarMaterial({
        organizationId: context.organization.id,
        carId: car.id,
        type: input.type,
        title: input.title,
        description: input.description,
        uri: FileStorageService.getPublicFileUrl(input.objectKey),
        objectKey: input.objectKey,
        mimeType: input.mimeType,
        authorId: context.user.id,
      });

      return CarMaterialSchema.parse(material);
    }),
    updateMaterial: this.organizationContractWithPermission({
      materials: ["update"],
    }).cars.updateMaterial.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      const material = await CarDbService.updateCarMaterial({
        id: input.id,
        organizationId: context.organization.id,
        carId: car.id,
        title: input.title,
        description: input.description,
        updatedBy: context.user.id,
      });

      return CarMaterialSchema.parse(material);
    }),
    deleteMaterial: this.organizationContractWithPermission({
      materials: ["delete"],
    }).cars.deleteMaterial.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      const material = await CarDbService.deleteCarMaterial({
        id: input.id,
        organizationId: context.organization.id,
        carId: car.id,
      });

      if (material.objectKey) {
        void FileStorageService.deleteObject(material.objectKey).catch((error) => {
          context.logger.error(error);
        });
      }

      return CarMaterialSchema.parse(material);
    }),
    createNote: this.organizationContractWithPermission({
      notes: ["create"],
    }).cars.createNote.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      const note = await CarDbService.createCarNote({
        organizationId: context.organization.id,
        carId: car.id,
        content: input.content,
        tag: input.tag,
        authorId: context.user.id,
      });

      return CarNoteSchema.parse(note);
    }),
    updateNote: this.organizationContractWithPermission({
      notes: ["update"],
    }).cars.updateNote.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      const note = await CarDbService.updateCarNote({
        id: input.id,
        organizationId: context.organization.id,
        carId: car.id,
        content: input.content,
        tag: input.tag,
        updatedBy: context.user.id,
      });

      return CarNoteSchema.parse(note);
    }),
    deleteNote: this.organizationContractWithPermission({
      notes: ["delete"],
    }).cars.deleteNote.handler(async ({ input, context }) => {
      const car = await _getCarOrThrow({
        organizationId: context.organization.id,
        registrationNumber: input.registrationNumber,
      });

      const note = await CarDbService.deleteCarNote({
        id: input.id,
        organizationId: context.organization.id,
        carId: car.id,
      });

      return CarNoteSchema.parse(note);
    }),
  };
}

const _getCarOrThrow = async ({
  organizationId,
  registrationNumber,
}: {
  organizationId: string;
  registrationNumber: string;
}) => {
  const car = await CarDbService.getCarByRegistrationNumber({
    organizationId,
    registrationNumber,
  });

  if (!car) {
    throw new ORPCError("NOT_FOUND", {
      message: "Nie znaleziono pojazdu.",
    });
  }

  return car;
};

const _getCarMaterialObjectKeyPrefix = ({
  carId,
  organizationId,
}: {
  carId: string;
  organizationId: string;
}) => {
  return `images/${_getCarMaterialDirectory({ carId, organizationId })}/`;
};

const _getCarMaterialDirectory = ({
  carId,
  organizationId,
}: {
  carId: string;
  organizationId: string;
}) => {
  return `organizations/${organizationId}/cars/${carId}/materials`;
};
