import { HttpInterceptorFn } from '@angular/common/http';

export const AuthInterceptor: HttpInterceptorFn = (req, next) => {
 // const token = localStorage.getItem('authToken')
  const clonedRequest = req.clone({
    setHeaders: {
      Authorization: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbkRhdGEiOnsiaWQiOiIwMTU1NDQ3Yy1lYmJlLTRhMTctODk1Yi1iY2UzZjA1NGY2NGMiLCJuYW1lIjoiU2hyaXNodGkgQmFuc2FsIFB2dCBMdGQuIiwiZW1haWwiOiJzaHJpc2h0aUBnbWFpbC5jb20iLCJ1c2VySWQiOiJzaHJpc2h0aUBnbWFpbC5jb20iLCJtb2JpbGUiOiI5Njc4ODc2Nzg3Iiwicm9sZSI6IkFETUlOIiwiZGVmYXVsdFJvbGUiOiJBZG1pbiJ9LCJpYXQiOjE3NTE0NTE2MDAsImV4cCI6MTc1MTUzODAwMH0.PvatZAH0k4p_lM-Do4XieZUm4tqgg7FamtYOKXsjCRU'
    }
  });
  return next(clonedRequest);
};
