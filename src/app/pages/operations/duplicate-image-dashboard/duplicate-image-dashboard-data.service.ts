import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { DuplicateDashboardUser, OpsFolderEmbeddingRecord } from './duplicate-image-dashboard.models';

@Injectable({
  providedIn: 'root'
})
export class DuplicateImageDashboardDataService {
  getUsers(): Observable<DuplicateDashboardUser[]> {
    return of(MOCK_USERS);
  }

  getFolders(): Observable<string[]> {
    const folderSet = new Set(MOCK_EMBEDDINGS.map((item) => item.folderName));
    return of(Array.from(folderSet).sort((a, b) => a.localeCompare(b)));
  }

  getEmbeddings(): Observable<OpsFolderEmbeddingRecord[]> {
    return of(MOCK_EMBEDDINGS);
  }
}

const MOCK_USERS: DuplicateDashboardUser[] = [
  { id: 'USR-1001', name: 'Amit Patel' },
  { id: 'USR-1002', name: 'Priya Sharma' },
  { id: 'USR-1003', name: 'Rohit Verma' }
];

const MOCK_EMBEDDINGS: OpsFolderEmbeddingRecord[] = [
  {
    id: '8b38fd2a-3ced-431b-afe6-7ae09a484b79',
    clientId: 1001,
    folderName: 'FMDocuments',
    bucketName: 'backup_ap',
    imageName: 'FMDocuments/P_GCHDR202100997_FRONT.jpg',
    pHash: 'af0a924ec47ed07c',
    source: 'GCS',
    createdAt: '2026-04-23T05:31:09.924Z',
    uploadDate: '2026-04-23T05:31:09.924Z',
    CFRNo: 'CFR-19021',
    APMLId: 'APML-211',
    group: 'front',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: 'c0b93c11-1218-4350-932f-240af1d0bb71',
    clientId: 1001,
    folderName: 'FMDocuments',
    bucketName: 'backup_ap',
    imageName: 'FMDocuments/P_GCHDR202100997_FRONT_COPY.jpg',
    pHash: 'af0a924ec47ed07c',
    source: 'GCS',
    createdAt: '2026-04-23T05:39:10.000Z',
    uploadDate: '2026-04-23T05:39:10.000Z',
    CFRNo: 'CFR-19021',
    APMLId: 'APML-211',
    group: 'front',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: '4a4f4e5a-755b-4f37-8d39-9e3b1a0f7f2c',
    clientId: 1001,
    folderName: 'FMDocuments',
    bucketName: 'backup_ap',
    imageName: 'FMDocuments/P_GCHDR202100997_BACK.jpg',
    pHash: '7f3ed5c8ba012dd0',
    source: 'AWS',
    createdAt: '2026-04-23T06:10:10.000Z',
    uploadDate: '2026-04-23T06:10:10.000Z',
    APMLId: 'APML-211',
    group: 'back',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: '62511f1f-5aeb-44f4-84a6-0e5200c32662',
    clientId: 1001,
    folderName: 'FMDocuments',
    bucketName: 'backup_ap',
    imageName: 'FMDocuments/P_GCHDR202100998_BACK.jpg',
    pHash: '7f3ed5c8ba012dd0',
    source: 'AWS',
    createdAt: '2026-04-23T06:15:10.000Z',
    uploadDate: '2026-04-23T06:15:10.000Z',
    APMLId: 'APML-213',
    group: 'back',
    uploadedByUserId: 'USR-1002'
  },
  {
    id: '37dbf611-90af-4f97-9871-37ea17898ccb',
    clientId: 1001,
    folderName: 'Insurance',
    bucketName: 'backup_ap',
    imageName: 'Insurance/INS_20260424_001.jpg',
    pHash: '5de2159cc278af22',
    source: 'GCS',
    createdAt: '2026-04-24T07:31:09.924Z',
    uploadDate: '2026-04-24T07:31:09.924Z',
    APMLId: 'APML-214',
    group: 'claim',
    uploadedByUserId: 'USR-1002'
  },
  {
    id: 'bb4efc7c-6b71-49e9-87bc-c8e743f227dc',
    clientId: 1001,
    folderName: 'Insurance',
    bucketName: 'backup_ap',
    imageName: 'Insurance/INS_20260424_001_DUP.jpg',
    pHash: '5de2159cc278af22',
    source: 'GCS',
    createdAt: '2026-04-24T07:35:09.924Z',
    uploadDate: '2026-04-24T07:35:09.924Z',
    APMLId: 'APML-214',
    group: 'claim',
    uploadedByUserId: 'USR-1002'
  },
  {
    id: '0dfcb5e1-e7e4-44c3-b8a2-c6d0294ca2f7',
    clientId: 1001,
    folderName: 'Insurance',
    bucketName: 'backup_ap',
    imageName: 'Insurance/INS_20260424_017.jpg',
    pHash: '3301ab74de95f0ec',
    source: 'AWS',
    createdAt: '2026-04-24T08:42:09.924Z',
    uploadDate: '2026-04-24T08:42:09.924Z',
    APMLId: 'APML-316',
    group: 'policy',
    uploadedByUserId: 'USR-1003'
  },
  {
    id: '61692856-8f5d-4a18-a6f0-6ffed90df8d8',
    clientId: 1001,
    folderName: 'Insurance',
    bucketName: 'backup_ap',
    imageName: 'Insurance/INS_20260424_017_COPY.jpg',
    pHash: '3301ab74de95f0ec',
    source: 'AWS',
    createdAt: '2026-04-24T08:49:09.924Z',
    uploadDate: '2026-04-24T08:49:09.924Z',
    APMLId: 'APML-316',
    group: 'policy',
    uploadedByUserId: 'USR-1003'
  },
  {
    id: '15ee3627-b2b4-4f91-b1c0-df5f9f807598',
    clientId: 1001,
    folderName: 'GatePass',
    bucketName: 'backup_ap',
    imageName: 'GatePass/GP_20260501_01.jpg',
    pHash: 'f3a4bc90021a77be',
    source: 'GCS',
    createdAt: '2026-05-01T10:31:09.924Z',
    uploadDate: '2026-05-01T10:31:09.924Z',
    APMLId: 'APML-455',
    group: 'entry',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: 'bbd205f4-fad7-4946-a2ad-e9fd43cf50a0',
    clientId: 1001,
    folderName: 'GatePass',
    bucketName: 'backup_ap',
    imageName: 'GatePass/GP_20260501_01_DUP.jpg',
    pHash: 'f3a4bc90021a77be',
    source: 'GCS',
    createdAt: '2026-05-01T10:33:09.924Z',
    uploadDate: '2026-05-01T10:33:09.924Z',
    APMLId: 'APML-455',
    group: 'entry',
    uploadedByUserId: 'USR-1003'
  },
  {
    id: '94f43d6a-c395-46e6-ac89-5efc42d418e4',
    clientId: 1001,
    folderName: 'GatePass',
    bucketName: 'backup_ap',
    imageName: 'GatePass/GP_20260501_02.jpg',
    pHash: '501f5d0a7337f98a',
    source: 'AWS',
    createdAt: '2026-05-01T10:45:09.924Z',
    uploadDate: '2026-05-01T10:45:09.924Z',
    APMLId: 'APML-455',
    group: 'exit',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: '0a38087b-5d59-4a56-b343-5cbf82f7746b',
    clientId: 1001,
    folderName: 'InvoiceDocs',
    bucketName: 'backup_ap',
    imageName: 'InvoiceDocs/INV_20001_A.jpg',
    pHash: 'cb88d0f11f45ee90',
    source: 'GCS',
    createdAt: '2026-05-03T11:31:09.924Z',
    uploadDate: '2026-05-03T11:31:09.924Z',
    APMLId: 'APML-512',
    group: 'invoice',
    uploadedByUserId: 'USR-1002'
  },
  {
    id: '7f9326be-1ab9-49be-99af-c9f1933f6927',
    clientId: 1001,
    folderName: 'InvoiceDocs',
    bucketName: 'backup_ap',
    imageName: 'InvoiceDocs/INV_20001_B.jpg',
    pHash: 'cb88d0f11f45ee90',
    source: 'GCS',
    createdAt: '2026-05-03T11:35:09.924Z',
    uploadDate: '2026-05-03T11:35:09.924Z',
    APMLId: 'APML-512',
    group: 'invoice',
    uploadedByUserId: 'USR-1002'
  },
  {
    id: '4ec99a8f-e2bf-4f1f-a31e-1d58179ec932',
    clientId: 1001,
    folderName: 'InvoiceDocs',
    bucketName: 'backup_ap',
    imageName: 'InvoiceDocs/INV_20002_A.jpg',
    pHash: '1ff460cc77dd0040',
    source: 'AWS',
    createdAt: '2026-05-03T12:20:09.924Z',
    uploadDate: '2026-05-03T12:20:09.924Z',
    APMLId: 'APML-513',
    group: 'invoice',
    uploadedByUserId: 'USR-1003'
  },
  {
    id: '77f98f99-e145-4cf0-b3e5-e642b513d602',
    clientId: 1001,
    folderName: 'InvoiceDocs',
    bucketName: 'backup_ap',
    imageName: 'InvoiceDocs/INV_20002_B.jpg',
    pHash: '1ff460cc77dd0040',
    source: 'AWS',
    createdAt: '2026-05-03T12:23:09.924Z',
    uploadDate: '2026-05-03T12:23:09.924Z',
    APMLId: 'APML-513',
    group: 'invoice',
    uploadedByUserId: 'USR-1003'
  },
  {
    id: 'c521675e-6084-4f6c-9589-df910ce5b6f8',
    clientId: 1001,
    folderName: 'VehicleDocs',
    bucketName: 'backup_ap',
    imageName: 'VehicleDocs/RC_10031.jpg',
    pHash: '0ca1590e229abbf7',
    source: 'GCS',
    createdAt: '2026-05-07T12:23:09.924Z',
    uploadDate: '2026-05-07T12:23:09.924Z',
    APMLId: 'APML-612',
    group: 'rc',
    uploadedByUserId: 'USR-1001'
  },
  {
    id: 'a11eb6ca-5ac4-46f8-a1d0-ea4b41b0ddf2',
    clientId: 1001,
    folderName: 'VehicleDocs',
    bucketName: 'backup_ap',
    imageName: 'VehicleDocs/RC_10031_DUP.jpg',
    pHash: '0ca1590e229abbf7',
    source: 'GCS',
    createdAt: '2026-05-07T12:33:09.924Z',
    uploadDate: '2026-05-07T12:33:09.924Z',
    APMLId: 'APML-612',
    group: 'rc',
    uploadedByUserId: 'USR-1001'
  }
];
