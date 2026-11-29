"""Phase 0 smoke tests for the heart-risk ML package."""

from heart_risk_ml import package_version


def test_package_version() -> None:
    """Verify package version string is populated."""
    assert package_version() == "0.1.0"
