# Appliance edition (upstream)

The live Azure appliance edition (Entra ID sign-in, Azure Resource Graph discovery, `validateMoveResources`, Azure Resource Mover execution, and Azure Container Apps deployment) lives upstream in [`saulpatinojr/HCW-MigrateOrchestrator_App`](https://github.com/saulpatinojr/HCW-MigrateOrchestrator_App) (its deployment guide is on the HCW documentation site, [Appliance deployment](https://docs.hybridcloudworks.com/apps/migrate-orchestrator/appliance-deployment/); the Terraform is in `infrastructure/terraform/` of that repository).

This repository (`saulpatinojr/HCW-MigrateOrchestrator_AddOn`) is the upload-only, in-memory lab edition (ADR-0008, ADR-0028) and has no cloud connectivity or execution surface by design.
