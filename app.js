// 课后反馈助手 - 主逻辑

// 安全函数：清理输入，防止 XSS
function sanitizeInput(input) {
    if (typeof input !== 'string') return '';
    // 移除 HTML 标签和危险字符
    return input
        .replace(/<[^>]*>/g, '')
        .replace(/[<>"'&]/g, (match) => {
            const escapeMap = {
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#39;',
                '&': '&amp;'
            };
            return escapeMap[match];
        })
        .substring(0, 100);
}

// 防抖函数：避免频繁触发
function debounce(func, wait = 300) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

// 数据存储
const STORAGE_KEYS = {
    CLASSES: 'feedback_classes',
    STUDENTS: 'feedback_students',
    FEEDBACK_HISTORY: 'feedback_history'
};

// 初始化数据
let classes = JSON.parse(localStorage.getItem(STORAGE_KEYS.CLASSES)) || [];
let students = JSON.parse(localStorage.getItem(STORAGE_KEYS.STUDENTS)) || [];
let feedbackHistory = JSON.parse(localStorage.getItem(STORAGE_KEYS.FEEDBACK_HISTORY)) || [];

// 当前状态
let currentState = {
    grade: '小学',
    subject: '数学',
    type: '单独反馈',
    selectedStudent: null,
    classDate: '2026-05-26',
    startTime: '09:00',
    endTime: '10:30',
    courseContent: '',
    evaluations: {
        attendance: { enabled: true, value: '准时' },
        concentration: { enabled: true, value: '比较专注' },
        understanding: { enabled: true, value: '基本理解' },
        participation: { enabled: true, value: '正常参与' },
        homework: { enabled: true, value: '按时完成' }
    },
    strengths: [],
    weaknesses: [],
    nextPlan: '继续深...',
    homework: { enabled: true, content: '' },
    style: '温和鼓励',
    feedbackText: '',
    supplement: ''
};

// 闪光点和薄弱点选项
const strengthsOptions = [
    '思维活跃', '积极参与', '认真听讲', '善于提问', 
    '举一反三', '基础扎实', '作业工整', '乐于助人',
    '专注认真', '有创造力', '善于总结', '勇于挑战'
];

const weaknessesOptions = [
    '注意力不集中', '作业马虎', '基础薄弱', '缺乏自信',
    '不善表达', '粗心大意', '需要督促', '理解较慢',
    '缺乏主动性', '容易分心', '作业拖拉', '需要加强练习'
];

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    setupEventListeners();
    updateUI();
});

// 初始化应用
function initializeApp() {
    // 设置日期为今天
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('classDate').value = today;
    currentState.classDate = today;
    
    // 加载保存的学生列表
    renderStudentTags();
    
    // 加载班级列表
    renderClassList();
    
    // 生成默认反馈
    generateFeedback();
}

// 设置事件监听器
function setupEventListeners() {
    // 学段选择
    document.querySelectorAll('.grade-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.grade-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentState.grade = this.dataset.grade;
            generateFeedback();
        });
    });

    // 学科选择
    document.querySelectorAll('.subject-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.subject-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentState.subject = this.dataset.subject;
            generateFeedback();
        });
    });

    // 反馈类型选择
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.type-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentState.type = this.dataset.type;
            generateFeedback();
        });
    });

    // 反馈风格选择
    document.querySelectorAll('.style-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            document.querySelectorAll('.style-btn').forEach(b => b.classList.remove('active'));
            this.classList.add('active');
            currentState.style = this.dataset.style;
            generateFeedback();
        });
    });

    // 日期和时间变化
    document.getElementById('classDate').addEventListener('change', function() {
        currentState.classDate = this.value;
        generateFeedback();
    });

    document.getElementById('startTime').addEventListener('change', function() {
        currentState.startTime = this.value;
        generateFeedback();
    });

    document.getElementById('endTime').addEventListener('change', function() {
        currentState.endTime = this.value;
        generateFeedback();
    });

    // 课程内容变化（添加防抖）
    document.getElementById('courseContent').addEventListener('input', debounce(function() {
        currentState.courseContent = this.value;
        generateFeedback();
    }, 300));

    // 评价项目变化
    document.querySelectorAll('.eval-item').forEach((item, index) => {
        const checkbox = item.querySelector('input[type="checkbox"]');
        const select = item.querySelector('select');
        
        checkbox.addEventListener('change', function() {
            const evalKey = ['attendance', 'concentration', 'understanding', 'participation', 'homework'][index];
            currentState.evaluations[evalKey].enabled = this.checked;
            generateFeedback();
        });
        
        select.addEventListener('change', function() {
            const evalKey = ['attendance', 'concentration', 'understanding', 'participation', 'homework'][index];
            currentState.evaluations[evalKey].value = this.value;
            generateFeedback();
        });
    });

    // 布置作业
    document.getElementById('homeworkCheck').addEventListener('change', function() {
        currentState.homework.enabled = this.checked;
        generateFeedback();
    });

    document.getElementById('homeworkContent').addEventListener('input', function() {
        currentState.homework.content = this.value;
        generateFeedback();
    });

    // 下次课计划
    document.getElementById('nextPlan').addEventListener('change', function() {
        currentState.nextPlan = this.value;
        generateFeedback();
    });

    // 闪光点选择
    document.getElementById('selectStrengths').addEventListener('click', function() {
        showSelectionModal('选择闪光点', strengthsOptions, currentState.strengths, (selected) => {
            currentState.strengths = selected;
            renderSelectedTags('strengthTags', selected);
            generateFeedback();
        });
    });

    // 薄弱点选择
    document.getElementById('selectWeaknesses').addEventListener('click', function() {
        showSelectionModal('选择薄弱点', weaknessesOptions, currentState.weaknesses, (selected) => {
            currentState.weaknesses = selected;
            renderSelectedTags('weaknessTags', selected);
            generateFeedback();
        });
    });

    // AI 润色按钮
    document.getElementById('aiPolishBtn').addEventListener('click', function() {
        const constraint = document.getElementById('aiConstraint').value;
        polishFeedback(constraint);
    });

    // 反馈内容变化
    document.getElementById('feedbackOutput').addEventListener('input', function() {
        currentState.feedbackText = this.value;
    });

    // 补充内容变化（添加防抖）
    document.getElementById('supplementInput').addEventListener('input', debounce(function() {
        currentState.supplement = this.value;
        generateFeedback();
    }, 300));

    // 保存并复制按钮
    document.getElementById('saveCopyBtn').addEventListener('click', function() {
        saveAndCopyFeedback();
    });

    // 重置按钮
    document.getElementById('resetBtn').addEventListener('click', function() {
        resetForm();
    });

    // 班级管理按钮
    document.getElementById('manageClassBtn').addEventListener('click', function() {
        showClassModal();
    });

    // 新增学生按钮
    document.getElementById('addStudentBtn').addEventListener('click', function() {
        showStudentModal();
    });

    // 班级管理弹窗关闭
    document.getElementById('classModalClose').addEventListener('click', hideClassModal);
    document.getElementById('classModalCloseBtn').addEventListener('click', hideClassModal);

    // 新增学生弹窗关闭
    document.getElementById('studentModalClose').addEventListener('click', hideStudentModal);
    document.getElementById('studentModalCloseBtn').addEventListener('click', hideStudentModal);

    // 添加班级
    document.getElementById('addClassBtn').addEventListener('click', addClass);

    // 添加学生
    document.getElementById('addStudentConfirmBtn').addEventListener('click', addStudent);

    // 弹窗关闭按钮
    document.getElementById('modalClose').addEventListener('click', hideSelectionModal);
    document.getElementById('modalCancel').addEventListener('click', hideSelectionModal);
    document.getElementById('modalConfirm').addEventListener('click', confirmSelection);

    // 底部导航
    document.querySelectorAll('.nav-item').forEach(item => {
        item.addEventListener('click', function() {
            document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
            this.classList.add('active');
            
            const page = this.dataset.page;
            
            // 隐藏所有页面
            document.querySelectorAll('.page').forEach(p => p.style.display = 'none');
            document.querySelector('.main-content').style.display = 'none';
            
            // 显示对应页面
            if (page === 'feedback') {
                document.querySelector('.main-content').style.display = 'flex';
            } else if (page === 'class') {
                document.getElementById('classPage').style.display = 'block';
                renderClassListPage();
            } else if (page === 'history') {
                document.getElementById('historyPage').style.display = 'block';
                renderHistoryList();
            }
        });
    });
    
    // 班级页面添加按钮
    document.getElementById('addClassBtnPage').addEventListener('click', addClassPage);
}

// 生成反馈文本
function generateFeedback() {
    let feedback = '';
    
    // 称呼 - 清理输入防止 XSS
    const studentName = sanitizeInput(currentState.selectedStudent || '学生');
    feedback += `${studentName}家长您好！\n\n`;
    
    // 上课时间
    feedback += `📅 上课时间：${currentState.classDate}\n`;
    feedback += `⏰ ${currentState.startTime} - ${currentState.endTime}\n\n`;
    
    // 课程内容 - 清理输入防止 XSS
    if (currentState.courseContent) {
        feedback += `📚 课程内容：${sanitizeInput(currentState.courseContent)}\n\n`;
    }
    
    // 学生表现 - 使用连续编号
    feedback += `✅ ${studentName}今天的表现：\n`;
    let itemIndex = 1;
    
    if (currentState.evaluations.attendance.enabled) {
        feedback += `  ${itemIndex++}️⃣ 出勤情况：${currentState.evaluations.attendance.value}\n`;
    }
    
    if (currentState.evaluations.concentration.enabled) {
        feedback += `  ${itemIndex++}️⃣ 专注度：${currentState.evaluations.concentration.value}\n`;
    }
    
    if (currentState.evaluations.understanding.enabled) {
        feedback += `  ${itemIndex++}️⃣ 理解程度：${currentState.evaluations.understanding.value}\n`;
    }
    
    if (currentState.evaluations.participation.enabled) {
        feedback += `  ${itemIndex++}️⃣ 课堂参与：${currentState.evaluations.participation.value}\n`;
    }
    
    if (currentState.evaluations.homework.enabled) {
        feedback += `  ${itemIndex++}️⃣ 作业完成：${currentState.evaluations.homework.value}\n`;
    }
    
    // 闪光点 - 清理输入
    if (currentState.strengths.length > 0) {
        feedback += `\n🌟 闪光点：\n`;
        currentState.strengths.forEach((strength, index) => {
            feedback += `  ${index + 1}. ${sanitizeInput(strength)}\n`;
        });
    }
    
    // 薄弱点 - 清理输入
    if (currentState.weaknesses.length > 0) {
        feedback += `\n⚠️ 需要加强：\n`;
        currentState.weaknesses.forEach((weakness, index) => {
            feedback += `  ${index + 1}. ${sanitizeInput(weakness)}\n`;
        });
    }
    
    // 下次课计划
    feedback += `\n📅 下次课计划：${currentState.nextPlan}\n`;
    
    // 作业布置 - 清理输入
    if (currentState.homework.enabled && currentState.homework.content) {
        feedback += `\n📝 作业布置：\n${sanitizeInput(currentState.homework.content)}\n`;
    }
    
    // 补充内容 - 清理输入
    if (currentState.supplement) {
        feedback += `\n💬 补充说明：\n${sanitizeInput(currentState.supplement)}\n`;
    }
    
    // 结束语
    feedback += `\n如有疑问随时沟通，感谢您的配合与支持！`;
    
    currentState.feedbackText = feedback;
    document.getElementById('feedbackOutput').value = feedback;
}

// AI 润色功能（模拟）
function polishFeedback(constraint) {
    const feedback = currentState.feedbackText;
    let polished = feedback;
    
    // 根据风格调整
    switch (currentState.style) {
        case '温和鼓励':
            polished = polished.replace(/需要加强/g, '还有进步空间');
            polished = polished.replace(/薄弱/g, '有待提升');
            break;
        case '热情活泼':
            polished = '🎉 ' + polished.replace(/您好/g, '家长您好呀');
            polished = polished.replace(/表现/g, '超棒表现');
            break;
        case '专业客观':
            polished = polished.replace(/🌟/g, '■');
            polished = polished.replace(/⚠️/g, '▲');
            break;
        case '简明扼要':
            // 删除一些空行和多余内容
            polished = polished.replace(/\n\n+/g, '\n');
            break;
        case '幽默风趣':
            polished = '😄 ' + polished;
            polished = polished.replace(/表现/g, '课堂表现（给个大大的赞）');
            break;
    }
    
    // 根据约束调整
    if (constraint.includes('200字') || constraint.includes('简短')) {
        const lines = polished.split('\n').filter(line => line.trim());
        polished = lines.slice(0, 10).join('\n') + '\n\n...（更多内容请查看详细报告）';
    }
    
    currentState.feedbackText = polished;
    document.getElementById('feedbackOutput').value = polished;
    
    // 显示提示
    showToast('AI 润色完成！');
}

// 显示选择弹窗
function showSelectionModal(title, options, selected, callback) {
    const modal = document.getElementById('selectionModal');
    const modalTitle = document.getElementById('modalTitle');
    const modalBody = document.getElementById('modalBody');
    
    modalTitle.textContent = title;
    
    // 生成选项
    let html = '<div class="options-grid">';
    options.forEach(option => {
        const isSelected = selected.includes(option);
        html += `<div class="option-item ${isSelected ? 'selected' : ''}" data-option="${option}">${option}</div>`;
    });
    html += '</div>';
    
    modalBody.innerHTML = html;
    
    // 存储回调
    modal.callback = callback;
    modal.selectedOptions = [...selected];
    
    // 添加点击事件
    modalBody.querySelectorAll('.option-item').forEach(item => {
        item.addEventListener('click', function() {
            const option = this.dataset.option;
            const index = modal.selectedOptions.indexOf(option);
            
            if (index > -1) {
                modal.selectedOptions.splice(index, 1);
                this.classList.remove('selected');
            } else {
                modal.selectedOptions.push(option);
                this.classList.add('selected');
            }
        });
    });
    
    modal.classList.add('show');
}

// 隐藏选择弹窗
function hideSelectionModal() {
    document.getElementById('selectionModal').classList.remove('show');
}

// 确认选择
function confirmSelection() {
    const modal = document.getElementById('selectionModal');
    if (modal.callback) {
        modal.callback(modal.selectedOptions);
    }
    hideSelectionModal();
}

// 渲染选中的标签
function renderSelectedTags(containerId, tags) {
    const container = document.getElementById(containerId);
    container.innerHTML = '';
    
    tags.forEach(tag => {
        const tagElement = document.createElement('div');
        tagElement.className = 'selected-tag';
        tagElement.innerHTML = `
            ${tag}
            <span class="remove" data-tag="${tag}">×</span>
        `;
        container.appendChild(tagElement);
    });
    
    // 添加删除事件
    container.querySelectorAll('.remove').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const tag = this.dataset.tag;
            const index = tags.indexOf(tag);
            if (index > -1) {
                tags.splice(index, 1);
                renderSelectedTags(containerId, tags);
                generateFeedback();
            }
        });
    });
}

// 显示班级管理弹窗
function showClassModal() {
    renderClassList();
    document.getElementById('classModal').classList.add('show');
}

// 隐藏班级管理弹窗
function hideClassModal() {
    document.getElementById('classModal').classList.remove('show');
}

// 渲染班级列表
function renderClassList() {
    const classList = document.getElementById('classList');
    classList.innerHTML = '';
    
    if (classes.length === 0) {
        classList.innerHTML = '<p style="color: #666; text-align: center;">暂无班级，请添加</p>';
        return;
    }
    
    classes.forEach(className => {
        const classItem = document.createElement('div');
        classItem.className = 'class-item';
        classItem.innerHTML = `
            <span class="class-name">${className}</span>
            <div class="class-actions">
                <button class="btn-delete" data-class="${className}">删除</button>
            </div>
        `;
        classList.appendChild(classItem);
    });
    
    // 添加删除事件
    classList.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            const className = this.dataset.class;
            deleteClass(className);
        });
    });
}

// 添加班级
function addClass() {
    const input = document.getElementById('newClassName');
    const className = sanitizeInput(input.value.trim());
    
    if (!className) {
        showToast('请输入班级名称');
        return;
    }
    
    if (className.length > 20) {
        showToast('班级名称不能超过20个字符');
        return;
    }
    
    if (classes.includes(className)) {
        showToast('班级已存在');
        return;
    }
    
    classes.push(className);
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
    
    input.value = '';
    renderClassList();
    showToast('班级添加成功');
}

// 删除班级
function deleteClass(className) {
    if (confirm(`确定要删除班级 "${className}" 吗？`)) {
        classes = classes.filter(c => c !== className);
        localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
        renderClassList();
        showToast('班级删除成功');
    }
}

// 显示学生弹窗
function showStudentModal() {
    document.getElementById('studentModal').classList.add('show');
}

// 隐藏学生弹窗
function hideStudentModal() {
    document.getElementById('studentModal').classList.remove('show');
}

// 添加学生
function addStudent() {
    const input = document.getElementById('newStudentName');
    const studentName = sanitizeInput(input.value.trim());
    
    if (!studentName) {
        showToast('请输入学生姓名');
        return;
    }
    
    if (studentName.length > 10) {
        showToast('学生姓名不能超过10个字符');
        return;
    }
    
    if (students.includes(studentName)) {
        showToast('学生已存在');
        return;
    }
    
    students.push(studentName);
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
    
    input.value = '';
    renderStudentTags();
    hideStudentModal();
    showToast('学生添加成功');
}

// 渲染学生标签
function renderStudentTags() {
    const container = document.getElementById('studentTags');
    container.innerHTML = '';
    
    students.forEach(student => {
        const tag = document.createElement('div');
        tag.className = 'student-tag';
        tag.innerHTML = `
            ${student}
            <span class="remove" data-student="${student}">×</span>
        `;
        container.appendChild(tag);
    });
    
    // 添加点击事件
    container.querySelectorAll('.student-tag').forEach(tag => {
        tag.addEventListener('click', function(e) {
            if (!e.target.classList.contains('remove')) {
                const student = this.textContent.replace('×', '').trim();
                selectStudent(student);
            }
        });
    });
    
    // 添加删除事件
    container.querySelectorAll('.remove').forEach(btn => {
        btn.addEventListener('click', function(e) {
            e.stopPropagation();
            const student = this.dataset.student;
            deleteStudent(student);
        });
    });
}

// 选择学生
function selectStudent(studentName) {
    currentState.selectedStudent = studentName;
    
    // 更新UI
    document.querySelectorAll('.student-tag').forEach(tag => {
        tag.style.background = '#e8f4fd';
        tag.style.color = '#1976d2';
    });
    
    const selectedTag = Array.from(document.querySelectorAll('.student-tag')).find(tag => 
        tag.textContent.replace('×', '').trim() === studentName
    );
    
    if (selectedTag) {
        selectedTag.style.background = '#667eea';
        selectedTag.style.color = 'white';
    }
    
    generateFeedback();
}

// 删除学生
function deleteStudent(studentName) {
    if (confirm(`确定要删除学生 "${studentName}" 吗？`)) {
        students = students.filter(s => s !== studentName);
        localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(students));
        
        if (currentState.selectedStudent === studentName) {
            currentState.selectedStudent = null;
        }
        
        renderStudentTags();
        showToast('学生删除成功');
    }
}

// 保存并复制反馈
function saveAndCopyFeedback() {
    const feedback = document.getElementById('feedbackOutput').value;
    
    if (!feedback.trim()) {
        showToast('反馈内容为空');
        return;
    }
    
    // 保存到历史记录
    const historyItem = {
        id: Date.now(),
        date: new Date().toISOString(),
        student: currentState.selectedStudent || '未选择学生',
        grade: currentState.grade,
        subject: currentState.subject,
        content: feedback,
        style: currentState.style
    };
    
    feedbackHistory.unshift(historyItem);
    localStorage.setItem(STORAGE_KEYS.FEEDBACK_HISTORY, JSON.stringify(feedbackHistory));
    
    // 复制到剪贴板
    navigator.clipboard.writeText(feedback).then(() => {
        showToast('反馈已保存并复制到剪贴板！');
    }).catch(() => {
        // 如果复制失败，使用传统方法
        const textarea = document.createElement('textarea');
        textarea.value = feedback;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
        showToast('反馈已保存并复制到剪贴板！');
    });
}

// 重置表单
function resetForm() {
    if (confirm('确定要重置所有内容吗？')) {
        // 重置状态
        currentState = {
            grade: '小学',
            subject: '数学',
            type: '单独反馈',
            selectedStudent: null,
            classDate: new Date().toISOString().split('T')[0],
            startTime: '09:00',
            endTime: '10:30',
            courseContent: '',
            evaluations: {
                attendance: { enabled: true, value: '准时' },
                concentration: { enabled: true, value: '比较专注' },
                understanding: { enabled: true, value: '基本理解' },
                participation: { enabled: true, value: '正常参与' },
                homework: { enabled: true, value: '按时完成' }
            },
            strengths: [],
            weaknesses: [],
            nextPlan: '继续深...',
            homework: { enabled: true, content: '' },
            style: '温和鼓励',
            feedbackText: '',
            supplement: ''
        };
        
        // 重置UI
        updateUI();
        generateFeedback();
        showToast('表单已重置');
    }
}

// 更新UI
function updateUI() {
    // 重置按钮状态
    document.querySelectorAll('.grade-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.grade === currentState.grade);
    });
    
    document.querySelectorAll('.subject-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.subject === currentState.subject);
    });
    
    document.querySelectorAll('.type-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.type === currentState.type);
    });
    
    document.querySelectorAll('.style-btn').forEach(btn => {
        btn.classList.toggle('active', btn.dataset.style === currentState.style);
    });
    
    // 重置输入框
    document.getElementById('classDate').value = currentState.classDate;
    document.getElementById('startTime').value = currentState.startTime;
    document.getElementById('endTime').value = currentState.endTime;
    document.getElementById('courseContent').value = currentState.courseContent;
    document.getElementById('homeworkCheck').checked = currentState.homework.enabled;
    document.getElementById('homeworkContent').value = currentState.homework.content;
    document.getElementById('nextPlan').value = currentState.nextPlan;
    document.getElementById('supplementInput').value = currentState.supplement;
    
    // 重置评价项目
    const evalItems = document.querySelectorAll('.eval-item');
    const evalKeys = ['attendance', 'concentration', 'understanding', 'participation', 'homework'];
    evalKeys.forEach((key, index) => {
        const item = evalItems[index];
        const checkbox = item.querySelector('input[type="checkbox"]');
        const select = item.querySelector('select');
        
        checkbox.checked = currentState.evaluations[key].enabled;
        select.value = currentState.evaluations[key].value;
    });
    
    // 重置标签
    renderSelectedTags('strengthTags', currentState.strengths);
    renderSelectedTags('weaknessTags', currentState.weaknesses);
    
    // 重置学生选择
    if (currentState.selectedStudent) {
        selectStudent(currentState.selectedStudent);
    }
}

// 渲染班级页面列表
function renderClassListPage() {
    const classList = document.getElementById('classListPage');
    classList.innerHTML = '';
    
    if (classes.length === 0) {
        classList.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">暂无班级，请添加</p>';
        return;
    }
    
    classes.forEach(className => {
        const classItem = document.createElement('div');
        classItem.className = 'class-item';
        classItem.innerHTML = `
            <span class="class-name">${className}</span>
            <div class="class-actions">
                <button class="btn-delete" data-class="${className}">删除</button>
            </div>
        `;
        classList.appendChild(classItem);
    });
    
    // 添加删除事件
    classList.querySelectorAll('.btn-delete').forEach(btn => {
        btn.addEventListener('click', function() {
            const className = this.dataset.class;
            deleteClass(className);
            renderClassListPage();
        });
    });
}

// 班级页面添加班级
function addClassPage() {
    const input = document.getElementById('newClassNamePage');
    const className = sanitizeInput(input.value.trim());
    
    if (!className) {
        showToast('请输入班级名称');
        return;
    }
    
    if (className.length > 20) {
        showToast('班级名称不能超过20个字符');
        return;
    }
    
    if (classes.includes(className)) {
        showToast('班级已存在');
        return;
    }
    
    classes.push(className);
    localStorage.setItem(STORAGE_KEYS.CLASSES, JSON.stringify(classes));
    
    input.value = '';
    renderClassListPage();
    renderClassList(); // 更新弹窗中的列表
    showToast('班级添加成功');
}

// 渲染历史记录列表
function renderHistoryList() {
    const historyList = document.getElementById('historyList');
    historyList.innerHTML = '';
    
    if (feedbackHistory.length === 0) {
        historyList.innerHTML = '<p style="color: #666; text-align: center; padding: 20px;">暂无历史记录</p>';
        return;
    }
    
    feedbackHistory.forEach(item => {
        const historyItem = document.createElement('div');
        historyItem.className = 'history-item';
        historyItem.innerHTML = `
            <div class="history-header">
                <span class="history-date">${new Date(item.date).toLocaleString('zh-CN')}</span>
                <span class="history-student">${item.student}</span>
                <span class="history-meta">${item.grade} · ${item.subject} · ${item.style}</span>
            </div>
            <div class="history-content">${item.content.substring(0, 100)}${item.content.length > 100 ? '...' : ''}</div>
            <div class="history-actions">
                <button class="btn-small" onclick="copyHistoryItem('${item.id}')">复制</button>
                <button class="btn-delete" onclick="deleteHistoryItem('${item.id}')">删除</button>
            </div>
        `;
        historyList.appendChild(historyItem);
    });
}

// 复制历史记录
function copyHistoryItem(id) {
    const item = feedbackHistory.find(h => h.id === parseInt(id));
    if (item) {
        navigator.clipboard.writeText(item.content).then(() => {
            showToast('已复制到剪贴板');
        }).catch(() => {
            showToast('复制失败');
        });
    }
}

// 删除历史记录
function deleteHistoryItem(id) {
    if (confirm('确定要删除这条记录吗？')) {
        feedbackHistory = feedbackHistory.filter(h => h.id !== parseInt(id));
        localStorage.setItem(STORAGE_KEYS.FEEDBACK_HISTORY, JSON.stringify(feedbackHistory));
        renderHistoryList();
        showToast('记录已删除');
    }
}

// 导出历史记录
function exportHistory(format = 'json') {
    if (feedbackHistory.length === 0) {
        showToast('暂无历史记录可导出');
        return;
    }
    
    let content, filename, mimeType;
    
    if (format === 'csv') {
        // CSV 格式
        const headers = ['日期', '学生', '学段', '学科', '风格', '反馈内容'];
        const rows = feedbackHistory.map(item => [
            new Date(item.date).toLocaleString('zh-CN'),
            item.student,
            item.grade,
            item.subject,
            item.style,
            `"${item.content.replace(/"/g, '""')}"`
        ]);
        content = [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
        filename = `反馈记录_${new Date().toISOString().split('T')[0]}.csv`;
        mimeType = 'text/csv;charset=utf-8';
    } else {
        // JSON 格式
        content = JSON.stringify(feedbackHistory, null, 2);
        filename = `反馈记录_${new Date().toISOString().split('T')[0]}.json`;
        mimeType = 'application/json;charset=utf-8';
    }
    
    // 创建下载链接
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast(`已导出 ${feedbackHistory.length} 条记录`);
}

// 显示提示消息
function showToast(message) {
    // 创建toast元素
    const toast = document.createElement('div');
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: #333;
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        z-index: 10000;
        animation: slideIn 0.3s ease;
    `;
    toast.textContent = message;
    
    // 添加动画样式
    if (!document.getElementById('toastStyles')) {
        const style = document.createElement('style');
        style.id = 'toastStyles';
        style.textContent = `
            @keyframes slideIn {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOut {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    document.body.appendChild(toast);
    
    // 3秒后移除
    setTimeout(() => {
        toast.style.animation = 'slideOut 0.3s ease';
        setTimeout(() => {
            if (toast.parentNode) {
                document.body.removeChild(toast);
            }
        }, 300);
    }, 3000);
}