import allure
import pytest


@allure.epic("UI Test Playground")
@allure.feature("Class Attribute")
@allure.title("Клик по primary-кнопке вызывает alert (попытка {attempt})")
@allure.severity(allure.severity_level.CRITICAL)
@pytest.mark.parametrize("attempt", [1, 2, 3])  # порядок классов на странице меняется
def test_primary_button_click_shows_alert(class_attr_page, attempt):
    class_attr_page.open().click_primary_button()
    text = class_attr_page.accept_alert_text()
    with allure.step(f"Проверить текст alert: '{text}'"):
        assert text == "Primary button pressed"
