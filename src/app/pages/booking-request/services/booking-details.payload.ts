export const BOOKING_DETAILS_POPUP_PAYLOAD = {
  include: {
    gcs: {
      select: {
        id: true,
        gcNumber: true,
        gcDate: true,
        totalPackages: true,
        totalWeight: true,
        createdAt: true,
        gcStatus: { select: { codeValue: true } },
        attachments: true
      }
    },
    trips: true,
    attachments: true,
    bookingJobs: {
      include: {
        bookingTask: {
          include: {
            taskActions: true,
            taskInstructions: true
          }
        },
        gc:{select:{
          id:true,
          gcNumber:true
        }}
      }
    }
  }
};
