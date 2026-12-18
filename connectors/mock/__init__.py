from packages.connector_sdk.base import ConnectorManifest, MockConnector, SideEffectType


def slack_mock() -> MockConnector:
    return MockConnector(
        ConnectorManifest(
            connector_id="mock.slack",
            vendor="Slack",
            supported_operations=["authorize", "read", "propose_write", "execute_approved_write"],
            required_oauth_scopes=["chat:write", "channels:read"],
            readable_fields=["channel_id", "message_text"],
            writable_fields=["message_text"],
            data_classifications=["INTERNAL", "CONFIDENTIAL"],
            side_effect_types=[SideEffectType.MESSAGE],
            idempotency_support=True,
            sandbox_support=True,
            verification_methods=["delivery_receipt_simulated"],
            rollback_capabilities=[],
        )
    )


def bamboohr_mock() -> MockConnector:
    return MockConnector(
        ConnectorManifest(
            connector_id="mock.bamboohr",
            vendor="BambooHR",
            supported_operations=["authorize", "read"],
            required_oauth_scopes=["employee:read"],
            readable_fields=["synthetic_employee_id", "fictional_role"],
            writable_fields=[],
            data_classifications=["SYNTHETIC"],
            side_effect_types=[SideEffectType.NONE],
            idempotency_support=True,
            sandbox_support=True,
            verification_methods=["echo"],
            rollback_capabilities=[],
        )
    )


def payroll_mock() -> MockConnector:
    return MockConnector(
        ConnectorManifest(
            connector_id="mock.payroll",
            vendor="MockPayroll",
            supported_operations=["authorize", "read", "propose_write"],
            required_oauth_scopes=[],
            readable_fields=["synthetic_employee_id"],
            writable_fields=[],
            data_classifications=["SYNTHETIC"],
            side_effect_types=[SideEffectType.MONEY_MOVEMENT],
            idempotency_support=False,
            sandbox_support=True,
            verification_methods=["reconcile"],
            rollback_capabilities=[],
        )
    )
