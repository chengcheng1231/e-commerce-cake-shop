# API Status

| Slice | Resource | Method | Endpoint | Request Type | Response Type | Status |
| --- | --- | --- | --- | --- | --- | --- |
| Phase 1: Development Environment | App | `GET` | `/api` | — | `string` | Implemented |
| 2.1 Product Catalog | Category | `GET` | `/api/admin/categories` | — | `CategoryListResponse` | Pending |
| 2.1 Product Catalog | Category | `POST` | `/api/admin/categories` | `CreateCategoryRequest` | `CategoryResponse` | Pending |
| 2.1 Product Catalog | Category | `PATCH` | `/api/admin/categories/:id` | `UpdateCategoryRequest` | `CategoryResponse` | Pending |
| 2.1 Product Catalog | Category | `DELETE` | `/api/admin/categories/:id` | — | `204 No Content` | Pending |
| 2.1 Product Catalog | Product | `GET` | `/api/admin/products` | — | `AdminProductListResponse` | Pending |
| 2.1 Product Catalog | Product | `GET` | `/api/admin/products/:id` | — | `AdminProductDetailResponse` | Pending |
| 2.1 Product Catalog | Product | `POST` | `/api/admin/products` | `CreateProductRequest` | `AdminProductDetailResponse` | Pending |
| 2.1 Product Catalog | Product | `PATCH` | `/api/admin/products/:id` | `UpdateProductRequest` | `AdminProductDetailResponse` | Pending |
| 2.1 Product Catalog | Product | `DELETE` | `/api/admin/products/:id` | — | `204 No Content` | Pending |
| 2.1 Product Catalog | Category | `GET` | `/api/categories` | — | `CategoryListResponse` | Pending |
| 2.1 Product Catalog | Product | `GET` | `/api/products` | — | `ProductListResponse` | Implemented |
| 2.1 Product Catalog | Product | `GET` | `/api/products/:id` | — | `ProductDetailResponse` | Pending |

Shared response types are exported from `@cake-shop/shared`. Error responses use `ApiErrorResponse`; runtime validation and error handling are part of API implementation.
