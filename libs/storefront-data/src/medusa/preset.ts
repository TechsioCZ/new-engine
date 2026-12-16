import type Medusa from "@medusajs/js-sdk"
import type { HttpTypes } from "@medusajs/types"

import { createAuthHooks } from "../auth/hooks"
import type { AuthHooks, CreateAuthHooksConfig } from "../auth/hooks"
import { createMedusaAuthService } from "../auth/medusa-service"
import type {
  MedusaAuthCredentials,
  MedusaAuthServiceConfig,
  MedusaConfirmCustomerAccountDeactivationInput,
  MedusaDeactivateCustomerAccountResult,
  MedusaRegisterData,
  MedusaRequestCustomerAccountDeactivationResult,
  MedusaUpdateCustomerData,
} from "../auth/medusa-service"
import type { AuthQueryKeys, AuthService } from "../auth/types"
import { createCartHooks } from "../cart/hooks"
import type { CartHooks, CreateCartHooksConfig } from "../cart/hooks"
import { createMedusaCartService } from "../cart/medusa-service"
import type {
  MedusaCartAddItemParams,
  MedusaCartCreateParams,
  MedusaCartServiceConfig,
  MedusaCartUpdateItemParams,
  MedusaCartUpdateParams,
  MedusaCompleteCartResult,
} from "../cart/medusa-service"
import type {
  AddLineItemInputBase,
  CartCreateInputBase,
  CartQueryKeys,
  UpdateCartInputBase,
  UpdateLineItemInputBase,
} from "../cart/types"
import { createCatalogHooks } from "../catalog/hooks"
import type { CatalogHooks, CreateCatalogHooksConfig } from "../catalog/hooks"
import type {
  createMedusaCatalogService,
  MedusaCatalogListInput,
  MedusaCatalogServiceConfig,
} from "../catalog/medusa-service"
import type { CatalogFacets, CatalogQueryKeys } from "../catalog/types"
import { createCategoryHooks } from "../categories/hooks"
import type {
  CategoryHooks,
  CreateCategoryHooksConfig,
} from "../categories/hooks"
import type {
  createMedusaCategoryService,
  MedusaCategoryDetailInput,
  MedusaCategoryListInput,
  MedusaCategoryServiceConfig,
} from "../categories/medusa-service"
import type { CategoryQueryKeys } from "../categories/types"
import { createCheckoutHooks } from "../checkout/hooks"
import type {
  CheckoutHooks,
  CreateCheckoutHooksConfig,
} from "../checkout/hooks"
import { createMedusaCheckoutService } from "../checkout/medusa-service"
import type { MedusaCheckoutServiceConfig } from "../checkout/medusa-service"
import type { CheckoutQueryKeys } from "../checkout/types"
import { createCollectionHooks } from "../collections/hooks"
import type {
  CollectionHooks,
  CreateCollectionHooksConfig,
} from "../collections/hooks"
import type {
  createMedusaCollectionService,
  MedusaCollectionDetailInput,
  MedusaCollectionListInput,
  MedusaCollectionServiceConfig,
} from "../collections/medusa-service"
import type { CollectionQueryKeys } from "../collections/types"
import { createCustomerHooks } from "../customers/hooks"
import type {
  CreateCustomerHooksConfig,
  CustomerHooks,
} from "../customers/hooks"
import { createMedusaCustomerService } from "../customers/medusa-service"
import type {
  MedusaCustomerAddressCreateInput,
  MedusaCustomerAddressUpdateInput,
  MedusaCustomerListInput,
  MedusaCustomerProfileUpdateInput,
} from "../customers/medusa-service"
import type {
  CustomerAddressCreateInputBase,
  CustomerAddressUpdateInputBase,
  CustomerQueryKeys,
  CustomerService,
} from "../customers/types"
import { createOrderHooks } from "../orders/hooks"
import type { CreateOrderHooksConfig, OrderHooks } from "../orders/hooks"
import type {
  MedusaOrderDetailHookInput,
  MedusaOrderDetailInput,
  MedusaOrderListHookInput,
  MedusaOrderListInput,
  MedusaOrderServiceConfig,
} from "../orders/medusa-service"
import type { OrderQueryKeys, OrderService } from "../orders/types"
import { createProductAttributeHooks } from "../product-attributes/hooks"
import type {
  CreateProductAttributeHooksConfig,
  ProductAttributeHooks,
} from "../product-attributes/hooks"
import type {
  MedusaProductAttributeServiceConfig,
  MedusaProductAttributesInput,
} from "../product-attributes/medusa-service"
import type {
  ProductAttribute,
  ProductAttributeQueryKeys,
  ProductAttributeService,
} from "../product-attributes/types"
import { createProductListHooks } from "../product-lists/hooks"
import type {
  CreateProductListHooksConfig,
  ProductListHooks,
} from "../product-lists/hooks"
import type {
  MedusaProductListDetailHookInput,
  MedusaProductListDetailInput,
  MedusaProductListDetailKeyInput,
  MedusaProductListListHookInput,
  MedusaProductListListInput,
  MedusaProductListListKeyInput,
  MedusaProductListServiceConfig,
} from "../product-lists/medusa-service"
import type {
  ProductListBase,
  ProductListItemBase,
  ProductListQueryKeys,
  ProductListService,
} from "../product-lists/types"
import { createProductLocationAvailabilityHooks } from "../product-location-availability/hooks"
import type {
  CreateProductLocationAvailabilityHooksConfig,
  ProductLocationAvailabilityHooks,
} from "../product-location-availability/hooks"
import type {
  MedusaProductLocationAvailabilityInput,
  MedusaProductLocationAvailabilityServiceConfig,
} from "../product-location-availability/medusa-service"
import type {
  ProductLocationAvailabilityQueryKeys,
  ProductLocationAvailabilityResponse,
  ProductLocationAvailabilityService,
} from "../product-location-availability/types"
import { createProductHooks } from "../products/hooks"
import type { CreateProductHooksConfig, ProductHooks } from "../products/hooks"
import type {
  createMedusaProductService,
  MedusaProductDetailInput,
  MedusaProductListInput,
  MedusaProductServiceConfig,
} from "../products/medusa-service"
import type { ProductQueryKeys } from "../products/types"
import { createRegionHooks } from "../regions/hooks"
import type { CreateRegionHooksConfig, RegionHooks } from "../regions/hooks"
import type {
  createMedusaRegionService,
  MedusaRegionDetailInput,
  MedusaRegionListInput,
} from "../regions/medusa-service"
import type { RegionQueryKeys } from "../regions/types"
import { createProductReviewHooks } from "../reviews/hooks"
import type {
  CreateProductReviewHooksConfig,
  ProductReviewHooks,
} from "../reviews/hooks"
import type {
  MedusaProductReviewListInput,
  MedusaProductReviewServiceConfig,
} from "../reviews/medusa-service"
import type {
  ProductReviewQueryKeys,
  ProductReviewService,
  ReviewBase,
} from "../reviews/types"
import type { CacheConfig } from "../shared/cache-config"
import type { ActiveCartQueryKeyMatcher } from "../shared/cart-cache-sync"
import type { QueryNamespace } from "../shared/query-keys"
import { createMedusaCartFlow } from "./cart-flow"
import { createMedusaCheckoutFlow } from "./checkout-flow"
import { resolveMedusaStorefrontFoundation } from "./foundation"
import type { MedusaStorefrontQueryKeys } from "./foundation"
import { createMedusaStorefrontServerReadPreset } from "./server-read"

type OmitFactoryConfig<TConfig> = Omit<
  TConfig,
  "service" | "queryKeys" | "queryKeyNamespace" | "cacheConfig"
>

type MedusaAuthHooksConfig = OmitFactoryConfig<
  CreateAuthHooksConfig<
    HttpTypes.StoreCustomer,
    MedusaAuthCredentials,
    MedusaRegisterData,
    MedusaUpdateCustomerData,
    unknown,
    string,
    string,
    MedusaRequestCustomerAccountDeactivationResult,
    MedusaConfirmCustomerAccountDeactivationInput,
    MedusaDeactivateCustomerAccountResult
  >
>

type MedusaAuthService = AuthService<
  HttpTypes.StoreCustomer,
  MedusaAuthCredentials,
  MedusaRegisterData,
  MedusaUpdateCustomerData,
  unknown,
  string,
  string,
  MedusaRequestCustomerAccountDeactivationResult,
  MedusaConfirmCustomerAccountDeactivationInput,
  MedusaDeactivateCustomerAccountResult
>

type MedusaCartHooksConfig<TAddressInput, TAddressPayload> = Omit<
  OmitFactoryConfig<
    CreateCartHooksConfig<
      HttpTypes.StoreCart,
      CartCreateInputBase,
      MedusaCartCreateParams,
      UpdateCartInputBase,
      MedusaCartUpdateParams,
      AddLineItemInputBase,
      MedusaCartAddItemParams,
      UpdateLineItemInputBase,
      MedusaCartUpdateItemParams,
      MedusaCompleteCartResult,
      TAddressInput,
      TAddressPayload
    >
  >,
  "buildAddParams"
> & {
  /**
   * Optional in preset config: Medusa default mapper is provided internally.
   */
  buildAddParams?: (input: AddLineItemInputBase) => MedusaCartAddItemParams
}

type MedusaCartFlowConfig = {
  isActiveCartQueryKey?: ActiveCartQueryKeyMatcher
}

type MedusaCheckoutHooksConfig = Omit<
  OmitFactoryConfig<
    CreateCheckoutHooksConfig<
      HttpTypes.StoreCart,
      HttpTypes.StoreCartShippingOption,
      HttpTypes.StorePaymentProvider,
      HttpTypes.StorePaymentCollection,
      HttpTypes.StoreCompleteCartResponse
    >
  >,
  "cartQueryKeys"
>

type MedusaProductHooksConfig<TProduct> = OmitFactoryConfig<
  CreateProductHooksConfig<
    TProduct,
    MedusaProductListInput,
    MedusaProductListInput,
    MedusaProductDetailInput,
    MedusaProductDetailInput
  >
>

type MedusaProductListHooksConfig = Omit<
  OmitFactoryConfig<
    CreateProductListHooksConfig<
      ProductListBase<ProductListItemBase>,
      ProductListItemBase,
      HttpTypes.StoreCart,
      MedusaProductListListHookInput,
      MedusaProductListListInput,
      MedusaProductListDetailHookInput,
      MedusaProductListDetailInput,
      MedusaProductListListKeyInput,
      MedusaProductListDetailKeyInput
    >
  >,
  "cartQueryKeys" | "cartStorage" | "isActiveCartQueryKey"
>

type MedusaProductReviewHooksConfig = OmitFactoryConfig<
  CreateProductReviewHooksConfig<
    ReviewBase,
    MedusaProductReviewListInput,
    MedusaProductReviewListInput
  >
>

type MedusaProductAttributeHooksConfig = OmitFactoryConfig<
  CreateProductAttributeHooksConfig<
    ProductAttribute,
    MedusaProductAttributesInput,
    MedusaProductAttributesInput
  >
>

type MedusaProductLocationAvailabilityHooksConfig = OmitFactoryConfig<
  CreateProductLocationAvailabilityHooksConfig<
    ProductLocationAvailabilityResponse,
    MedusaProductLocationAvailabilityInput,
    MedusaProductLocationAvailabilityInput
  >
>

type MedusaOrderHooksConfig = OmitFactoryConfig<
  CreateOrderHooksConfig<
    HttpTypes.StoreOrder,
    MedusaOrderListHookInput,
    MedusaOrderListInput,
    MedusaOrderDetailHookInput,
    MedusaOrderDetailInput
  >
>

type MedusaOrderService = OrderService<
  HttpTypes.StoreOrder,
  MedusaOrderListInput,
  MedusaOrderDetailInput
>

type MedusaProductListService = ProductListService<
  ProductListBase<ProductListItemBase>,
  ProductListItemBase,
  HttpTypes.StoreCart,
  MedusaProductListListInput,
  MedusaProductListDetailInput
>

type MedusaProductReviewService = ProductReviewService<
  ReviewBase,
  MedusaProductReviewListInput
>

type MedusaProductAttributeService = ProductAttributeService<
  ProductAttribute,
  MedusaProductAttributesInput
>

type MedusaProductLocationAvailabilityService =
  ProductLocationAvailabilityService<
    ProductLocationAvailabilityResponse,
    MedusaProductLocationAvailabilityInput
  >

type MedusaCustomerAddressUpdateHookInput = MedusaCustomerAddressUpdateInput & {
  addressId?: string
}

type MedusaCustomerHooksConfig<
  TCreateInput extends CustomerAddressCreateInputBase,
  TUpdateInput extends CustomerAddressUpdateInputBase,
> = OmitFactoryConfig<
  CreateCustomerHooksConfig<
    HttpTypes.StoreCustomer,
    HttpTypes.StoreCustomerAddress,
    MedusaCustomerListInput,
    MedusaCustomerListInput,
    TCreateInput,
    MedusaCustomerAddressCreateInput,
    TUpdateInput,
    MedusaCustomerAddressUpdateInput,
    MedusaCustomerProfileUpdateInput,
    MedusaCustomerProfileUpdateInput
  >
>

type MedusaCustomerService = CustomerService<
  HttpTypes.StoreCustomer,
  HttpTypes.StoreCustomerAddress,
  MedusaCustomerListInput,
  MedusaCustomerAddressCreateInput,
  MedusaCustomerAddressUpdateInput,
  MedusaCustomerProfileUpdateInput
>

type MedusaRegionHooksConfig = OmitFactoryConfig<
  CreateRegionHooksConfig<
    HttpTypes.StoreRegion,
    MedusaRegionListInput,
    MedusaRegionListInput,
    MedusaRegionDetailInput,
    MedusaRegionDetailInput
  >
>

type MedusaCategoryHooksConfig<TCategory> = OmitFactoryConfig<
  CreateCategoryHooksConfig<
    TCategory,
    MedusaCategoryListInput,
    MedusaCategoryListInput,
    MedusaCategoryDetailInput,
    MedusaCategoryDetailInput
  >
>

type MedusaCollectionHooksConfig<TCollection> = OmitFactoryConfig<
  CreateCollectionHooksConfig<
    TCollection,
    MedusaCollectionListInput,
    MedusaCollectionListInput,
    MedusaCollectionDetailInput,
    MedusaCollectionDetailInput
  >
>

type MedusaCatalogHooksConfig<TProduct, TFacets> = Omit<
  CreateCatalogHooksConfig<
    TProduct,
    MedusaCatalogListInput,
    MedusaCatalogListInput,
    TFacets
  >,
  | "service"
  | "queryKeys"
  | "queryKeyNamespace"
  | "cacheConfig"
  | "fallbackFacets"
>

type IsExactly<TLeft, TRight> = [TLeft] extends [TRight]
  ? [TRight] extends [TLeft]
    ? true
    : false
  : false

type MedusaCatalogPresetConfig<TProduct, TFacets> = {
  serviceConfig?: MedusaCatalogServiceConfig<
    TProduct,
    MedusaCatalogListInput,
    TFacets
  >
  hooks?: MedusaCatalogHooksConfig<TProduct, TFacets>
  queryKeys?: CatalogQueryKeys<MedusaCatalogListInput>
}

type MedusaCatalogPresetOption<TProduct, TFacets> =
  IsExactly<TFacets, CatalogFacets> extends true
    ? {
        catalog?: MedusaCatalogPresetConfig<TProduct, TFacets> & {
          fallbackFacets?: TFacets
        }
      }
    : {
        catalog: MedusaCatalogPresetConfig<TProduct, TFacets> & {
          fallbackFacets: TFacets
        }
      }

type CreateMedusaStorefrontPresetConfigBase<
  TProduct = HttpTypes.StoreProduct,
  TCategory = HttpTypes.StoreProductCategory,
  TCollection = HttpTypes.StoreCollection,
  TCartAddressInput = Record<string, unknown>,
  TCartAddressPayload = Record<string, unknown>,
  TCustomerAddressCreateInput extends CustomerAddressCreateInputBase =
    MedusaCustomerAddressCreateInput,
  TCustomerAddressUpdateInput extends CustomerAddressUpdateInputBase =
    MedusaCustomerAddressUpdateHookInput,
> = {
  sdk: Medusa
  queryKeyNamespace?: QueryNamespace
  cacheConfig?: CacheConfig
  auth?: {
    service?: MedusaAuthService
    serviceConfig?: MedusaAuthServiceConfig
    hooks?: MedusaAuthHooksConfig
    queryKeys?: AuthQueryKeys
  }
  cart?: {
    serviceConfig?: MedusaCartServiceConfig
    hooks?: MedusaCartHooksConfig<TCartAddressInput, TCartAddressPayload>
    queryKeys?: CartQueryKeys
    flow?: MedusaCartFlowConfig
  }
  checkout?: {
    serviceConfig?: MedusaCheckoutServiceConfig
    hooks?: MedusaCheckoutHooksConfig
    queryKeys?: CheckoutQueryKeys
  }
  products?: {
    serviceConfig?: MedusaProductServiceConfig<
      TProduct,
      MedusaProductListInput,
      MedusaProductDetailInput
    >
    hooks?: MedusaProductHooksConfig<TProduct>
    queryKeys?: ProductQueryKeys<
      MedusaProductListInput,
      MedusaProductDetailInput
    >
  }
  productLists?: {
    service?: MedusaProductListService
    serviceConfig?: MedusaProductListServiceConfig<
      ProductListBase<ProductListItemBase>,
      ProductListItemBase,
      HttpTypes.StoreCart
    >
    hooks?: MedusaProductListHooksConfig
    queryKeys?: ProductListQueryKeys<
      MedusaProductListListKeyInput,
      MedusaProductListDetailKeyInput
    >
  }
  productAttributes?: {
    service?: MedusaProductAttributeService
    serviceConfig?: MedusaProductAttributeServiceConfig
    hooks?: MedusaProductAttributeHooksConfig
    queryKeys?: ProductAttributeQueryKeys<MedusaProductAttributesInput>
  }
  productLocationAvailability?: {
    service?: MedusaProductLocationAvailabilityService
    serviceConfig?: MedusaProductLocationAvailabilityServiceConfig
    hooks?: MedusaProductLocationAvailabilityHooksConfig
    queryKeys?: ProductLocationAvailabilityQueryKeys<MedusaProductLocationAvailabilityInput>
  }
  reviews?: {
    service?: MedusaProductReviewService
    serviceConfig?: MedusaProductReviewServiceConfig<ReviewBase>
    hooks?: MedusaProductReviewHooksConfig
    queryKeys?: ProductReviewQueryKeys<MedusaProductReviewListInput>
  }
  orders?: {
    service?: MedusaOrderService
    serviceConfig?: MedusaOrderServiceConfig
    hooks?: MedusaOrderHooksConfig
    queryKeys?: OrderQueryKeys<MedusaOrderListInput, MedusaOrderDetailInput>
  }
  customers?: {
    service?: MedusaCustomerService
    hooks?: MedusaCustomerHooksConfig<
      TCustomerAddressCreateInput,
      TCustomerAddressUpdateInput
    >
    queryKeys?: CustomerQueryKeys<MedusaCustomerListInput>
  }
  regions?: {
    hooks?: MedusaRegionHooksConfig
    queryKeys?: RegionQueryKeys<MedusaRegionListInput, MedusaRegionDetailInput>
  }
  categories?: {
    serviceConfig?: MedusaCategoryServiceConfig<
      TCategory,
      MedusaCategoryListInput,
      MedusaCategoryDetailInput
    >
    hooks?: MedusaCategoryHooksConfig<TCategory>
    queryKeys?: CategoryQueryKeys<
      MedusaCategoryListInput,
      MedusaCategoryDetailInput
    >
  }
  collections?: {
    serviceConfig?: MedusaCollectionServiceConfig<
      TCollection,
      MedusaCollectionListInput,
      MedusaCollectionDetailInput
    >
    hooks?: MedusaCollectionHooksConfig<TCollection>
    queryKeys?: CollectionQueryKeys<
      MedusaCollectionListInput,
      MedusaCollectionDetailInput
    >
  }
}

export type CreateMedusaStorefrontPresetConfig<
  TProduct = HttpTypes.StoreProduct,
  TCategory = HttpTypes.StoreProductCategory,
  TCollection = HttpTypes.StoreCollection,
  TCatalogProduct = HttpTypes.StoreProduct,
  TCatalogFacets = CatalogFacets,
  TCartAddressInput = Record<string, unknown>,
  TCartAddressPayload = Record<string, unknown>,
  TCustomerAddressCreateInput extends CustomerAddressCreateInputBase =
    MedusaCustomerAddressCreateInput,
  TCustomerAddressUpdateInput extends CustomerAddressUpdateInputBase =
    MedusaCustomerAddressUpdateHookInput,
> = CreateMedusaStorefrontPresetConfigBase<
  TProduct,
  TCategory,
  TCollection,
  TCartAddressInput,
  TCartAddressPayload,
  TCustomerAddressCreateInput,
  TCustomerAddressUpdateInput
> &
  MedusaCatalogPresetOption<TCatalogProduct, TCatalogFacets>

type MedusaStorefrontServices<
  TProduct,
  TCategory,
  TCollection,
  TCatalogProduct,
  TCatalogFacets,
> = {
  auth: MedusaAuthService
  cart: ReturnType<typeof createMedusaCartService>
  checkout: ReturnType<typeof createMedusaCheckoutService>
  products: ReturnType<
    typeof createMedusaProductService<
      TProduct,
      MedusaProductListInput,
      MedusaProductDetailInput
    >
  >
  productLists: MedusaProductListService
  productAttributes: MedusaProductAttributeService
  productLocationAvailability: MedusaProductLocationAvailabilityService
  reviews: MedusaProductReviewService
  orders: MedusaOrderService
  customers: MedusaCustomerService
  regions: ReturnType<typeof createMedusaRegionService>
  categories: ReturnType<
    typeof createMedusaCategoryService<
      TCategory,
      MedusaCategoryListInput,
      MedusaCategoryDetailInput
    >
  >
  collections: ReturnType<
    typeof createMedusaCollectionService<
      TCollection,
      MedusaCollectionListInput,
      MedusaCollectionDetailInput
    >
  >
  catalog: ReturnType<
    typeof createMedusaCatalogService<
      TCatalogProduct,
      MedusaCatalogListInput,
      TCatalogFacets
    >
  >
}

type MedusaStorefrontHooks<
  TProduct,
  TCategory,
  TCollection,
  TCatalogProduct,
  TCatalogFacets,
  TCartAddressInput,
  TCartAddressPayload,
  TCustomerAddressCreateInput extends CustomerAddressCreateInputBase,
  TCustomerAddressUpdateInput extends CustomerAddressUpdateInputBase,
> = {
  auth: AuthHooks<
    HttpTypes.StoreCustomer,
    MedusaAuthCredentials,
    MedusaRegisterData,
    MedusaUpdateCustomerData,
    unknown,
    string,
    string,
    MedusaRequestCustomerAccountDeactivationResult,
    MedusaConfirmCustomerAccountDeactivationInput,
    MedusaDeactivateCustomerAccountResult
  >
  cart: CartHooks<
    HttpTypes.StoreCart,
    CartCreateInputBase,
    MedusaCartCreateParams,
    UpdateCartInputBase,
    MedusaCartUpdateParams,
    AddLineItemInputBase,
    MedusaCartAddItemParams,
    UpdateLineItemInputBase,
    MedusaCartUpdateItemParams,
    MedusaCompleteCartResult,
    TCartAddressInput,
    TCartAddressPayload
  >
  checkout: CheckoutHooks<
    HttpTypes.StoreCart,
    HttpTypes.StoreCartShippingOption,
    HttpTypes.StorePaymentProvider,
    HttpTypes.StorePaymentCollection,
    HttpTypes.StoreCompleteCartResponse
  >
  products: ProductHooks<
    TProduct,
    MedusaProductListInput,
    MedusaProductDetailInput
  >
  productLists: ProductListHooks<
    ProductListBase<ProductListItemBase>,
    ProductListItemBase,
    HttpTypes.StoreCart,
    MedusaProductListListHookInput,
    MedusaProductListDetailHookInput
  >
  productAttributes: ProductAttributeHooks<
    ProductAttribute,
    MedusaProductAttributesInput
  >
  productLocationAvailability: ProductLocationAvailabilityHooks<
    ProductLocationAvailabilityResponse,
    MedusaProductLocationAvailabilityInput
  >
  reviews: ProductReviewHooks<
    ReviewBase,
    MedusaProductReviewListInput,
    MedusaProductReviewListInput
  >
  orders: OrderHooks<
    HttpTypes.StoreOrder,
    MedusaOrderListHookInput,
    MedusaOrderDetailHookInput
  >
  customers: CustomerHooks<
    HttpTypes.StoreCustomer,
    HttpTypes.StoreCustomerAddress,
    MedusaCustomerListInput,
    MedusaCustomerListInput,
    TCustomerAddressCreateInput,
    MedusaCustomerAddressCreateInput,
    TCustomerAddressUpdateInput,
    MedusaCustomerAddressUpdateInput,
    MedusaCustomerProfileUpdateInput,
    MedusaCustomerProfileUpdateInput
  >
  regions: RegionHooks<
    HttpTypes.StoreRegion,
    MedusaRegionListInput,
    MedusaRegionListInput,
    MedusaRegionDetailInput,
    MedusaRegionDetailInput
  >
  categories: CategoryHooks<
    TCategory,
    MedusaCategoryListInput,
    MedusaCategoryListInput,
    MedusaCategoryDetailInput,
    MedusaCategoryDetailInput
  >
  collections: CollectionHooks<
    TCollection,
    MedusaCollectionListInput,
    MedusaCollectionListInput,
    MedusaCollectionDetailInput,
    MedusaCollectionDetailInput
  >
  catalog: CatalogHooks<
    TCatalogProduct,
    MedusaCatalogListInput,
    MedusaCatalogListInput,
    TCatalogFacets
  >
}

type MedusaStorefrontPresetResult<
  TProduct,
  TCategory,
  TCollection,
  TCatalogProduct,
  TCatalogFacets,
  TCartAddressInput,
  TCartAddressPayload,
  TCustomerAddressCreateInput extends CustomerAddressCreateInputBase,
  TCustomerAddressUpdateInput extends CustomerAddressUpdateInputBase,
> = {
  namespace: QueryNamespace
  cacheConfig: CacheConfig
  queryKeys: MedusaStorefrontQueryKeys
  services: MedusaStorefrontServices<
    TProduct,
    TCategory,
    TCollection,
    TCatalogProduct,
    TCatalogFacets
  >
  hooks: MedusaStorefrontHooks<
    TProduct,
    TCategory,
    TCollection,
    TCatalogProduct,
    TCatalogFacets,
    TCartAddressInput,
    TCartAddressPayload,
    TCustomerAddressCreateInput,
    TCustomerAddressUpdateInput
  >
  flows: {
    cart: ReturnType<typeof createMedusaCartFlow>
    checkout: ReturnType<typeof createMedusaCheckoutFlow>
  }
}

const createDefaultCatalogFacets = (): CatalogFacets => ({
  status: [],
  form: [],
  brand: [],
  ingredient: [],
  price: {
    min: null,
    max: null,
  },
})

export { createMedusaStorefrontQueryKeys } from "./foundation"

export type { MedusaStorefrontQueryKeys } from "./foundation"

/**
 * Create a complete Medusa storefront data preset with shared namespace/cache config.
 *
 * This factory intentionally wires query keys/services/hooks for every domain in one
 * place so applications can keep only thin customer-specific override modules.
 */
export function createMedusaStorefrontPreset<
  TProduct = HttpTypes.StoreProduct,
  TCategory = HttpTypes.StoreProductCategory,
  TCollection = HttpTypes.StoreCollection,
  TCatalogProduct = HttpTypes.StoreProduct,
  TCatalogFacets = CatalogFacets,
  TCartAddressInput = Record<string, unknown>,
  TCartAddressPayload = Record<string, unknown>,
  TCustomerAddressCreateInput extends CustomerAddressCreateInputBase =
    MedusaCustomerAddressCreateInput,
  TCustomerAddressUpdateInput extends CustomerAddressUpdateInputBase =
    MedusaCustomerAddressUpdateHookInput,
>(
  config: CreateMedusaStorefrontPresetConfig<
    TProduct,
    TCategory,
    TCollection,
    TCatalogProduct,
    TCatalogFacets,
    TCartAddressInput,
    TCartAddressPayload,
    TCustomerAddressCreateInput,
    TCustomerAddressUpdateInput
  >
): MedusaStorefrontPresetResult<
  TProduct,
  TCategory,
  TCollection,
  TCatalogProduct,
  TCatalogFacets,
  TCartAddressInput,
  TCartAddressPayload,
  TCustomerAddressCreateInput,
  TCustomerAddressUpdateInput
> {
  const {
    namespace,
    cacheConfig: resolvedCacheConfig,
    defaultQueryKeys,
  } = resolveMedusaStorefrontFoundation(config)

  const resolveQueryKeys = () => ({
    auth: config.auth?.queryKeys ?? defaultQueryKeys.auth,
    cart: config.cart?.queryKeys ?? defaultQueryKeys.cart,
    checkout: config.checkout?.queryKeys ?? defaultQueryKeys.checkout,
    products: config.products?.queryKeys ?? defaultQueryKeys.products,
    productLists:
      config.productLists?.queryKeys ?? defaultQueryKeys.productLists,
    productAttributes:
      config.productAttributes?.queryKeys ?? defaultQueryKeys.productAttributes,
    productLocationAvailability:
      config.productLocationAvailability?.queryKeys ??
      defaultQueryKeys.productLocationAvailability,
    reviews: config.reviews?.queryKeys ?? defaultQueryKeys.reviews,
    orders: config.orders?.queryKeys ?? defaultQueryKeys.orders,
    customers: config.customers?.queryKeys ?? defaultQueryKeys.customers,
    regions: config.regions?.queryKeys ?? defaultQueryKeys.regions,
    categories: config.categories?.queryKeys ?? defaultQueryKeys.categories,
    collections: config.collections?.queryKeys ?? defaultQueryKeys.collections,
    catalog: config.catalog?.queryKeys ?? defaultQueryKeys.catalog,
  })
  const queryKeys = resolveQueryKeys()

  const serverRead = createMedusaStorefrontServerReadPreset<
    TProduct,
    TCategory,
    TCollection,
    TCatalogProduct,
    TCatalogFacets
  >({
    sdk: config.sdk,
    queryKeyNamespace: namespace,
    cacheConfig: resolvedCacheConfig,
    products: {
      serviceConfig: config.products?.serviceConfig,
      hooks: config.products?.hooks,
      queryKeys: queryKeys.products,
    },
    productLists: {
      service: config.productLists?.service,
      serviceConfig: config.productLists?.serviceConfig,
      hooks: config.productLists?.hooks,
      queryKeys: queryKeys.productLists,
    },
    productAttributes: {
      service: config.productAttributes?.service,
      serviceConfig: config.productAttributes?.serviceConfig,
      hooks: config.productAttributes?.hooks,
      queryKeys: queryKeys.productAttributes,
    },
    productLocationAvailability: {
      service: config.productLocationAvailability?.service,
      serviceConfig: config.productLocationAvailability?.serviceConfig,
      queryKeys: queryKeys.productLocationAvailability,
    },
    reviews: {
      service: config.reviews?.service,
      serviceConfig: config.reviews?.serviceConfig,
      hooks: config.reviews?.hooks,
      queryKeys: queryKeys.reviews,
    },
    orders: {
      service: config.orders?.service,
      serviceConfig: config.orders?.serviceConfig,
      hooks: config.orders?.hooks,
      queryKeys: queryKeys.orders,
    },
    regions: {
      hooks: config.regions?.hooks,
      queryKeys: queryKeys.regions,
    },
    categories: {
      serviceConfig: config.categories?.serviceConfig,
      hooks: config.categories?.hooks,
      queryKeys: queryKeys.categories,
    },
    collections: {
      serviceConfig: config.collections?.serviceConfig,
      hooks: config.collections?.hooks,
      queryKeys: queryKeys.collections,
    },
    catalog: {
      serviceConfig: config.catalog?.serviceConfig,
      hooks: config.catalog?.hooks,
      queryKeys: queryKeys.catalog,
    },
  })

  const resolveServices = () => ({
    auth:
      config.auth?.service ??
      createMedusaAuthService(config.sdk, config.auth?.serviceConfig),
    cart: createMedusaCartService(config.sdk, config.cart?.serviceConfig),
    checkout: createMedusaCheckoutService(
      config.sdk,
      config.checkout?.serviceConfig
    ),
    products: serverRead.services.products,
    productLists: serverRead.services.productLists,
    productAttributes: serverRead.services.productAttributes,
    productLocationAvailability:
      serverRead.services.productLocationAvailability,
    reviews: serverRead.services.reviews,
    orders: serverRead.services.orders,
    customers:
      config.customers?.service ?? createMedusaCustomerService(config.sdk),
    regions: serverRead.services.regions,
    categories: serverRead.services.categories,
    collections: serverRead.services.collections,
    catalog: serverRead.services.catalog,
  })
  const services = resolveServices()

  const authHookOverrides = config.auth?.hooks
  const authInvalidationOverrides = authHookOverrides?.invalidateOnAuthChange
  const cartHookOverrides = config.cart?.hooks
  const cartFlowOverrides = config.cart?.flow
  const checkoutHookOverrides = config.checkout?.hooks
  const customerHookOverrides = config.customers?.hooks
  const resolvedCheckoutActiveCartQueryKey =
    checkoutHookOverrides?.isActiveCartQueryKey ??
    cartFlowOverrides?.isActiveCartQueryKey

  const resolveAuthInvalidateOnAuthChange = () => {
    const presetAuthInvalidateKeys = [
      queryKeys.customers.all(),
      queryKeys.orders.all(),
      queryKeys.productLists.all(),
    ]
    const presetAuthRemoveOnLogoutKeys = [
      queryKeys.customers.all(),
      queryKeys.orders.all(),
      queryKeys.productLists.all(),
    ]
    return {
      includeDefaults: authInvalidationOverrides?.includeDefaults ?? false,
      invalidate: [
        ...presetAuthInvalidateKeys,
        ...(authInvalidationOverrides?.invalidate ?? []),
      ],
      removeOnLogout: [
        ...presetAuthRemoveOnLogoutKeys,
        ...(authInvalidationOverrides?.removeOnLogout ?? []),
      ],
    }
  }
  const resolvedAuthInvalidateOnAuthChange = resolveAuthInvalidateOnAuthChange()

  // Safe: non-default facet shapes must provide catalog.fallbackFacets via
  // CreateMedusaStorefrontPresetConfig, so the default fallback is only used
  // for the built-in CatalogFacets shape.
  const fallbackCatalogFacets = (config.catalog?.fallbackFacets ??
    createDefaultCatalogFacets()) as TCatalogFacets
  const buildMedusaAddLineItemParams = (
    input: AddLineItemInputBase
  ): MedusaCartAddItemParams => ({
    variant_id: input.variantId,
    quantity: input.quantity ?? 1,
    ...(input.metadata ? { metadata: input.metadata } : {}),
  })

  // flat declarative hook assembly; each domain adds one independent object property.
  const createHooks = () => ({
    auth: createAuthHooks({
      ...authHookOverrides,
      service: services.auth,
      queryKeys: queryKeys.auth,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
      invalidateOnAuthChange: resolvedAuthInvalidateOnAuthChange,
    }),
    cart: createCartHooks<
      HttpTypes.StoreCart,
      CartCreateInputBase,
      MedusaCartCreateParams,
      UpdateCartInputBase,
      MedusaCartUpdateParams,
      AddLineItemInputBase,
      MedusaCartAddItemParams,
      UpdateLineItemInputBase,
      MedusaCartUpdateItemParams,
      MedusaCompleteCartResult,
      TCartAddressInput,
      TCartAddressPayload
    >({
      ...cartHookOverrides,
      service: services.cart,
      queryKeys: queryKeys.cart,
      buildAddParams:
        cartHookOverrides?.buildAddParams ?? buildMedusaAddLineItemParams,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    checkout: createCheckoutHooks({
      ...checkoutHookOverrides,
      isActiveCartQueryKey: resolvedCheckoutActiveCartQueryKey,
      service: services.checkout,
      queryKeys: queryKeys.checkout,
      cartQueryKeys: queryKeys.cart,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    products: createProductHooks<
      TProduct,
      MedusaProductListInput,
      MedusaProductListInput,
      MedusaProductDetailInput,
      MedusaProductDetailInput
    >({
      ...config.products?.hooks,
      service: services.products,
      queryKeys: queryKeys.products,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    productLists: createProductListHooks<
      ProductListBase<ProductListItemBase>,
      ProductListItemBase,
      HttpTypes.StoreCart,
      MedusaProductListListHookInput,
      MedusaProductListListInput,
      MedusaProductListDetailHookInput,
      MedusaProductListDetailInput,
      MedusaProductListListKeyInput,
      MedusaProductListDetailKeyInput
    >({
      ...config.productLists?.hooks,
      service: services.productLists,
      queryKeys: queryKeys.productLists,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
      cartQueryKeys: queryKeys.cart,
      cartStorage: cartHookOverrides?.cartStorage,
      isActiveCartQueryKey: resolvedCheckoutActiveCartQueryKey,
    }),
    productAttributes: createProductAttributeHooks({
      ...config.productAttributes?.hooks,
      service: services.productAttributes,
      queryKeys: queryKeys.productAttributes,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    productLocationAvailability: createProductLocationAvailabilityHooks({
      ...config.productLocationAvailability?.hooks,
      service: services.productLocationAvailability,
      queryKeys: queryKeys.productLocationAvailability,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    reviews: createProductReviewHooks<
      ReviewBase,
      MedusaProductReviewListInput,
      MedusaProductReviewListInput
    >({
      ...config.reviews?.hooks,
      service: services.reviews,
      queryKeys: queryKeys.reviews,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    orders: createOrderHooks<
      HttpTypes.StoreOrder,
      MedusaOrderListHookInput,
      MedusaOrderListInput,
      MedusaOrderDetailHookInput,
      MedusaOrderDetailInput
    >({
      ...config.orders?.hooks,
      service: services.orders,
      queryKeys: queryKeys.orders,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    customers: createCustomerHooks<
      HttpTypes.StoreCustomer,
      HttpTypes.StoreCustomerAddress,
      MedusaCustomerListInput,
      MedusaCustomerListInput,
      TCustomerAddressCreateInput,
      MedusaCustomerAddressCreateInput,
      TCustomerAddressUpdateInput,
      MedusaCustomerAddressUpdateInput,
      MedusaCustomerProfileUpdateInput,
      MedusaCustomerProfileUpdateInput
    >({
      ...customerHookOverrides,
      service: services.customers,
      queryKeys: queryKeys.customers,
      authQueryKeys: customerHookOverrides?.authQueryKeys ?? queryKeys.auth,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    regions: createRegionHooks({
      ...config.regions?.hooks,
      service: services.regions,
      queryKeys: queryKeys.regions,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    categories: createCategoryHooks({
      ...config.categories?.hooks,
      service: services.categories,
      queryKeys: queryKeys.categories,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    collections: createCollectionHooks({
      ...config.collections?.hooks,
      service: services.collections,
      queryKeys: queryKeys.collections,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
    catalog: createCatalogHooks({
      ...config.catalog?.hooks,
      service: services.catalog,
      queryKeys: queryKeys.catalog,
      fallbackFacets: fallbackCatalogFacets,
      queryKeyNamespace: namespace,
      cacheConfig: resolvedCacheConfig,
    }),
  })
  const hooks = createHooks()

  const storefront = {
    namespace,
    cacheConfig: resolvedCacheConfig,
    queryKeys,
    services,
    hooks,
  }

  const createFlows = () => ({
    cart: createMedusaCartFlow({
      storefront,
      cartStorage: cartHookOverrides?.cartStorage,
      isActiveCartQueryKey: cartFlowOverrides?.isActiveCartQueryKey,
    }),
    checkout: createMedusaCheckoutFlow({
      storefront,
      cartStorage: cartHookOverrides?.cartStorage,
      isActiveCartQueryKey: resolvedCheckoutActiveCartQueryKey,
    }),
  })
  const flows = createFlows()

  return {
    ...storefront,
    flows,
  }
}
