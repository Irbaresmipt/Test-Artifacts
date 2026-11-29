import allure
import pytest


@allure.epic("UI Test Playground")
@allure.feature("Text Input")
@allure.title("Кнопка переименована в '{name}'")
@allure.severity(allure.severity_level.NORMAL)
@pytest.mark.parametrize("name", ["My Button", "Автотест", "123"])
def test_button_renamed_after_click(text_input_page, name):
    text_input_page.open().set_button_name(name).click_button()
    actual = text_input_page.get_button_text()
    with allure.step(f"Проверить, что текст кнопки '{actual}' == '{name}'"):
        assert actual == name
