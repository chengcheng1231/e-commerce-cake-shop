# API Status

| Slice | Resource | Method | Endpoint | Request Type | Response Type | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 2.1 Admin Authentication | Auth | `POST` | `/api/admin/auth/google` | `GoogleLoginRequest` | `LoginResponse` | Implemented (real Google sign-in verified) |
| 2.1 Admin Authentication | Auth | `POST` | `/api/admin/auth/logout` | — | `204 No Content` | Implemented |
| 2.1 Admin Authentication | Auth | `GET` | `/api/admin/auth/me` | — | `MeResponse` | Implemented |
| 2.2 Category Management | Category | `GET` | `/api/admin/categories` | — | `CategoryListResponse` | Implemented (`AuthGuard` protected) |
| 2.2 Category Management | Category | `POST` | `/api/admin/categories` | `CreateCategoryRequest` | `CategoryResponse` | Implemented |
| 2.2 Category Management | Category | `PATCH` | `/api/admin/categories/:id` | `UpdateCategoryRequest` | `CategoryResponse` | Implemented |
| 2.2 Category Management | Category | `DELETE` | `/api/admin/categories/:id` | — | `204 No Content` | Implemented |
| 2.2 Category Management | Category | `GET` | `/api/categories` | — | `CategoryListResponse` | Implemented |
| 2.3 Product Catalog | Product | `GET` | `/api/admin/products` | — | `AdminProductListResponse` | Implemented |
| 2.3 Product Catalog | Product | `GET` | `/api/admin/products/:id` | — | `AdminProductDetailResponse` | Implemented |
| 2.3 Product Catalog | Product | `POST` | `/api/admin/products` | `CreateProductRequest` | `AdminProductDetailResponse` | Implemented |
| 2.3 Product Catalog | Product | `PATCH` | `/api/admin/products/:id` | `UpdateProductRequest` | `AdminProductDetailResponse` | Implemented |
| 2.3 Product Catalog | Product | `DELETE` | `/api/admin/products/:id` | — | `204 No Content` | Implemented |
| 2.3 Product Catalog | Product | `GET` | `/api/products` | — | `ProductListResponse` | Implemented |
| 2.3 Product Catalog | Product | `GET` | `/api/products/:id` | — | `ProductDetailResponse` | Implemented |

Shared response types are exported from `@cake-shop/shared`. Error responses use `ApiErrorResponse`; runtime validation and error handling are part of API implementation.

Product creation accepts `images[].objectKey` under `products/`. Responses return public `imageUrl` values using `IMAGE_BASE_URL` or local development placeholders.

`PATCH /api/admin/products/:id` returns the updated detail (`200`). Omitted fields stay unchanged. Each supplied array replaces that collection, including option values. Send `[]` to clear it. Include an item's `id` to keep or edit it and omit `id` to add it. Existing images need only `id` and `sortOrder`. New images require `objectKey` and `sortOrder`. Removing an image removes its database record only.

`DELETE /api/admin/products/:id` permanently removes the product and its related records in one transaction. The category and stored image files remain intact.
