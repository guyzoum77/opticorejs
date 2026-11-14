import{at as e,o as t,st as n,t as r}from"./jsx-runtime-Yykwgpsd.js";import{a as i,c as a,i as o,l as s,n as c,o as l,r as u,s as d,t as f,u as p}from"./TweaksPanel-BDqpZgg-.js";import{n as m,t as h}from"./SyntaxCodeBlock-CiGb3YMU.js";var g=n(e(),1),_=r(),v=`export class InvoiceEntity {
  private readonly _id: string;
  private _amount: number;
  private _updatedAt: Date;

  constructor(id: string, amount: number, updatedAt: Date = new Date()) {
    this._id = id;
    this._amount = amount;
    this._updatedAt = updatedAt;
    this.validate();
  }

  get id(): string { return this._id; }
  get amount(): number { return this._amount; }

  public touch(): void {
    this._updatedAt = new Date();
  }

  private validate(): void {
    if (!this._id?.trim()) {
        throw new Error("[InvoiceEntity] id must not be empty.");
    }
    if (this._amount < 0) {
        throw new Error("[InvoiceEntity] amount must not be negative.");
    }
  }
}`,y=`import { IInvoiceRepository } from "../ports/repositories/invoice.repository.interface";
import { InvoiceDtoMapper, InvoiceResponseDto } from "../dtos/invoice.dto";

export class InvoiceUseCase {
  constructor(private readonly repository: IInvoiceRepository) {}

  async findAll(): Promise<InvoiceResponseDto[]> {
    const entities = await this.repository.findAll();
    return InvoiceDtoMapper.toResponseList(entities);
  }

  async findById(id: string): Promise<InvoiceResponseDto | null> {
    const entity = await this.repository.findById(id);
    return entity ? InvoiceDtoMapper.toResponse(entity) : null;
  }
}`,b=`export interface IInvoiceRepository {
  findAll(): Promise<InvoiceEntity[]>;
  findById(id: string): Promise<InvoiceEntity | null>;
  create(entity: InvoiceEntity): Promise<InvoiceEntity>;
}`,x=`import { QueryBuilder, Sql } from "opticore-postgres";
import { IInvoiceRepository } from "../ports/repositories/invoice.repository.interface";

export class InvoiceRepository implements IInvoiceRepository {
  constructor(private readonly sql: Sql) {}

  async findAll(): Promise<InvoiceEntity[]> {
    const rows = await new QueryBuilder("invoices")
      .orderBy("createdAt", "DESC")
      .execute(this.sql);
    return rows.map((r: any) => new InvoiceEntity(r.id, r.amount, r.updatedAt));
  }

  async findById(id: string): Promise<InvoiceEntity | null> {
    const row = await new QueryBuilder("invoices")
        .where("id", id)
        .first(this.sql);
    return row ? new InvoiceEntity(row.id, row.amount, row.updatedAt) : null;
  }

  async create(entity: InvoiceEntity): Promise<InvoiceEntity> {
    await new QueryBuilder("invoices").insert(entity).execute(this.sql);
    return entity;
  }
}`,S=`
import { OpticoreRoutingFactory, ICustomContext, IMultipleRouteDefinition } from "opticore-router";
import { InvoiceController } from "../adapters/controllers/invoice.controller";

export const InvoiceHandlerRouter: () => IMultipleRouteDefinition = () =>
  OpticoreRoutingFactory.routes(InvoiceController, [
    {
        path: "/invoices",
        method: "get",
        middlewares: [],
        handler: (ctx: ICustomContext) => InvoiceController.findAll(ctx.req, ctx.res)
    },
    {
        path: "/invoices/:id",
        method: "get",
        middlewares: [],
        handler: (ctx: ICustomContext) => InvoiceController.findById(ctx.req, ctx.res)
    },
  ]);

import { TFeatureRoutes } from "opticore-router";

export const InvoiceRouter: TFeatureRoutes = {
  routes: [
     {
        path: InvoiceHandlerRouter().path,
        handler: InvoiceHandlerRouter().handler
     }
  ],
};`,C=`import { SContainer, ContainerCore } from "opticore-dependency-inject";
import { InvoiceRepository } from "./infrastructure/adapters/repositories/invoice.repository";
import { InvoiceUseCase } from "./application/use-cases/invoice.usecase";

const container = new SContainer("en", [
  { key: "InvoiceRepository", factory: () => new InvoiceRepository(sql), scope: "singleton" },
  {
    key: "InvoiceUseCase",
    factory: (c?: ContainerCore) => new InvoiceUseCase(c!.resolve("InvoiceRepository")),
    scope: "singleton",
  },
]);

const invoiceUseCase = container.getService<InvoiceUseCase>("InvoiceUseCase");
container.listDependencies();`,w={accent:`#0B5DF4`,theme:`dark`,density:`comfortable`};function T(){let[e,t]=(0,g.useState)(!1),[n,r]=(0,g.useState)(`entities`),[,,T]=s();p(()=>t(!0));let E=[{id:`entities`,label:T.sb_entities},{id:`use-cases`,label:T.sb_uc},{id:`ports`,label:T.sb_ports},{id:`routing`,label:T.sb_routing},{id:`di`,label:T.sb_di}];(0,g.useEffect)(()=>{let e=[`entities`,`use-cases`,`ports`,`routing`,`di`],t=new IntersectionObserver(e=>{let t=e.filter(e=>e.isIntersecting).sort((e,t)=>e.boundingClientRect.top-t.boundingClientRect.top);t.length&&r(t[0].target.id)},{rootMargin:`-80px 0px -70% 0px`,threshold:0});return e.forEach(e=>{let n=document.getElementById(e);n&&t.observe(n)}),()=>t.disconnect()},[]);let[D,O]=a(w);(0,g.useEffect)(()=>{document.documentElement.style.setProperty(`--brand`,D.accent),document.documentElement.dataset.theme=D.theme,document.documentElement.dataset.density=D.density},[D.accent,D.theme,D.density]);let k=e=>t=>{let n=document.getElementById(e);n&&(t.preventDefault(),n.scrollIntoView({behavior:`smooth`}),r(e))};return(0,_.jsxs)(_.Fragment,{children:[(0,_.jsx)(i,{active:`docs`,onSearch:()=>t(!0)}),(0,_.jsx)(l,{open:e,onClose:()=>t(!1)}),(0,_.jsxs)(`div`,{className:`docs-shell`,children:[(0,_.jsx)(m,{activeId:n,onScrollTo:k}),(0,_.jsxs)(`main`,{className:`docs-body`,children:[(0,_.jsxs)(`p`,{className:`crumb`,children:[T.crumb,` `,(0,_.jsx)(`span`,{children:`›`}),` `,T.sb_concepts]}),(0,_.jsx)(`h1`,{style:{color:`var(--accent)`},children:T.cc_title}),(0,_.jsx)(`p`,{className:`lede`,children:T.cc_lede}),(0,_.jsx)(`h2`,{id:`entities`,className:`major`,children:T.cc_entities_h}),(0,_.jsx)(`p`,{children:T.cc_entities_p}),(0,_.jsx)(h,{tabs:[`invoice.entity.ts`],codes:[v]}),(0,_.jsxs)(`ul`,{children:[(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`_id / _amount / _updatedAt`}),` — `,T.cc_entities_ex_fields]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`constructor(id, amount, updatedAt)`}),` — `,T.cc_entities_ex_ctor]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`get id() / get amount()`}),` — `,T.cc_entities_ex_getters]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`touch()`}),` — `,T.cc_entities_ex_touch]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`validate()`}),` — `,T.cc_entities_ex_validate]})]}),(0,_.jsx)(`h2`,{id:`use-cases`,className:`major`,children:T.cc_uc_h}),(0,_.jsx)(`p`,{children:T.cc_uc_p}),(0,_.jsx)(h,{tabs:[`invoice.usecase.ts`],codes:[y]}),(0,_.jsxs)(`ul`,{children:[(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`IInvoiceRepository`}),` — `,T.cc_uc_ex_port]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`constructor(private readonly repository)`}),` —`,` `,T.cc_uc_ex_ctor]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`findAll() / findById(id)`}),` — `,T.cc_uc_ex_methods]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`InvoiceDtoMapper`}),` — `,T.cc_uc_ex_mapper]})]}),(0,_.jsx)(`h2`,{id:`ports`,className:`major`,children:T.cc_ports_h}),(0,_.jsx)(`p`,{children:T.cc_ports_p}),(0,_.jsx)(h,{tabs:[`invoice.repository.interface.ts`,`invoice.repository.ts`],codes:[b,x]}),(0,_.jsxs)(`ul`,{children:[(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`interface IInvoiceRepository`}),` — `,T.cc_ports_ex_iface]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`findAll() / findById() / create()`}),` —`,` `,T.cc_ports_ex_methods]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`implements IInvoiceRepository`}),` — `,T.cc_ports_ex_impl]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`constructor(private readonly sql: Sql)`}),` —`,` `,T.cc_ports_ex_ctor]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`new QueryBuilder(...).execute(this.sql)`}),` —`,` `,T.cc_ports_ex_query]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`new InvoiceEntity(r.id, r.amount, r.updatedAt)`}),` —`,` `,T.cc_ports_ex_map]})]}),(0,_.jsx)(`h2`,{id:`routing`,className:`major`,children:T.cc_routing_h}),(0,_.jsx)(`p`,{children:T.cc_routing_p}),(0,_.jsx)(h,{tabs:[`invoice.router.handler.ts`],codes:[S]}),(0,_.jsxs)(`ul`,{children:[(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`OpticoreRoutingFactory.routes(Controller, [...])`}),` —`,` `,T.cc_routing_ex_factory]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`path / method / middlewares / handler`}),` —`,` `,T.cc_routing_ex_fields]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`(ctx: ICustomContext) => ...`}),` — `,T.cc_routing_ex_ctx]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`IMultipleRouteDefinition`}),` — `,T.cc_routing_ex_type]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`TFeatureRoutes`}),` — `,T.cc_routing_ex_feature]})]}),(0,_.jsx)(`h2`,{id:`di`,className:`major`,children:T.cc_di_h}),(0,_.jsx)(`p`,{children:T.cc_di_p}),(0,_.jsx)(h,{tabs:[`container.ts`],codes:[C]}),(0,_.jsxs)(`ul`,{children:[(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`new SContainer("en", [...])`}),` — `,T.cc_di_ex_lang]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`key`}),` — `,T.cc_di_ex_key]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`factory`}),` — `,T.cc_di_ex_factory]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`scope: "singleton"`}),` — `,T.cc_di_ex_scope]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`c?.resolve("InvoiceRepository")`}),` — `,T.cc_di_ex_resolve]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`container.getService<T>("Key")`}),` —`,` `,T.cc_di_ex_getservice]}),(0,_.jsxs)(`li`,{children:[(0,_.jsx)(`code`,{children:`container.listDependencies()`}),` — `,T.cc_di_ex_list]})]}),(0,_.jsxs)(`div`,{className:`callout`,children:[(0,_.jsx)(d,{name:`info`,size:20,className:`icon`}),(0,_.jsxs)(`p`,{children:[(0,_.jsx)(`strong`,{children:T.cc_legacy_b}),T.cc_legacy]})]}),(0,_.jsxs)(`div`,{className:`page-foot`,children:[(0,_.jsxs)(`a`,{href:`/docs`,style:{textAlign:`left`},children:[(0,_.jsx)(`span`,{className:`dir`,children:T.docs_prev}),(0,_.jsx)(`span`,{className:`lbl`,children:T.sb_started})]}),(0,_.jsxs)(`a`,{href:`/docs/features`,children:[(0,_.jsx)(`span`,{className:`dir`,children:T.docs_next_link}),(0,_.jsx)(`span`,{className:`lbl`,children:T.sb_features})]})]})]}),(0,_.jsxs)(`aside`,{className:`docs-toc`,children:[(0,_.jsx)(`h5`,{children:T.docs_toc_label}),E.map(e=>(0,_.jsx)(`a`,{href:`#`+e.id,onClick:k(e.id),className:n===e.id?`active`:``,children:e.label},e.id))]})]}),(0,_.jsxs)(o,{title:`Tweaks`,children:[(0,_.jsx)(u,{label:`Accent`,children:(0,_.jsx)(f,{label:`Color`,value:D.accent,onChange:e=>O(`accent`,e),options:[`#0B5DF4`,`#276FF5`,`#094CC8`,`#073B9C`]})}),(0,_.jsxs)(u,{label:`Appearance`,children:[(0,_.jsx)(c,{label:`Theme`,value:D.theme,onChange:e=>O(`theme`,e),options:[{value:`dark`,label:`Dark`},{value:`light`,label:`Light`}]}),(0,_.jsx)(c,{label:`Density`,value:D.density,onChange:e=>O(`density`,e),options:[{value:`comfortable`,label:`Comfortable`},{value:`compact`,label:`Compact`}]})]})]})]})}function E(){return[{title:`Core Concepts — OptiCoreJS Documentation`}]}var D=t(function(){return(0,_.jsx)(T,{})});export{D as default,E as meta};