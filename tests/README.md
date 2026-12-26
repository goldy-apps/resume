测试使用虚构资料和模拟账号，不访问真实私人数据。
- node tests/gem-local.cjs：字段与所有模板、保守润色
- node tests/resume-unit.cjs：需要 @napi-rs/canvas、pdf-lib、docx 及中文字体，真实画布、PDF/Word/附件输出；生成测试文件应在打包前删除。
- node tests/import-local.cjs：需要 tesseract.js 7、pdfjs-dist 5.6.205、@napi-rs/canvas、pdf-lib、docx 和中文字体；本地 OCR、PDF文字、DOCX 解压、冲突及归档测试。OCR 姓名误识别已知，必须核对。
- node tests/resume-mobile-browser.cjs：需要完整 Chromium 与 127.0.0.1:8765 静态站点 /resume/、同源 /english/ 依赖。当前环境 Chromium 二进制不完整，未完成运行。真实 iPhone 仍需独立验收。
- node tests/resume-language.cjs：实际语言模块+Resume业务与Data的 VM 验证，无需浏览器；不等同于视觉测试。
- CHROMIUM_PATH=/path/to/chromium RESUME_TEST_ORIGIN=http://127.0.0.1:8765 node tests/resume-my-browser.cjs：完整同源浏览器预览，复验「我的」资源、菜单去重、品牌、中英文及12套模板。须独立在DOT机器执行。

1613：node tests/resume-icons.cjs 验证 6组23子项图标映射与选中；node tests/resume-language.cjs 新增祖先选择器负例场景。实际浏览器验收运行 CHROMIUM_PATH=/path/to/chromium RESUME_TEST_ORIGIN=http://127.0.0.1:8765 node tests/resume-1613-browser.cjs，八种宽度/语言组合；需完整同源临时预览。
