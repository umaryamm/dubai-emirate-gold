import { Body, Controller, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../common/jwt-auth.guard';
import { Roles, RolesGuard } from '../common/roles.guard';
import { CreateItemsDto, CreateProductDto, ListProductsQuery, SetFeatureLockDto, UpdateProductDto } from './dto/product.dto';
import { ProductsService } from './products.service';

@Controller()
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  // Public
  @Get('products')
  list(@Query() q: ListProductsQuery) {
    return this.products.list(q.category);
  }

  @Get('products/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.products.bySlug(slug);
  }

  @Get('feature-locks')
  locks() {
    return this.products.publicLocks();
  }

  // Admin
  @Post('admin/products')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch('admin/products/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  @Post('admin/products/:id/items')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  createItems(@Param('id') id: string, @Body() dto: CreateItemsDto) {
    return this.products.createItems(id, dto);
  }

  @Get('admin/feature-locks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  allLocks() {
    return this.products.allLocks();
  }

  @Put('admin/feature-locks')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN')
  setLock(@Body() dto: SetFeatureLockDto) {
    return this.products.setLock(dto);
  }
}
