import React, { useState, useCallback, useEffect } from 'react';
import Wizard from './components/Wizard';
import StepEnvCheck from './components/StepEnvCheck';
import StepModelConfig from './components/StepModelConfig';
import StepProjectConfig from './components/StepProjectConfig';
import StepWechatBind from './components/StepWechatBind';
import StepServiceStart from './components/StepServiceStart';
import StepFinish from './components/StepFinish';

const STEPS = [
  { id: 'env', title: '环境检测', subtitle: '检查依赖' },
  { id: 'model', title: '模型配置', subtitle: 'API 与映射' },
  { id: 'project', title: '项目配置', subtitle: '工作目录' },
  { id: 'wechat', title: '微信绑定', subtitle: '扫码连接' },
  { id: 'service', title: '服务启动', subtitle: '守护进程' },
  { id: 'finish', title: '完成', subtitle: '开始使用' },
];

export default function App() {
  const [currentStep, setCurrentStep] = useState(0);
  const [envData, setEnvData] = useState(null);
  const [modelConfig, setModelConfig] = useState({
    provider: 'deepseek',
    apiKey: '',
    apiBase: '',
    haikuModel: 'deepseek-v4-flash',
    sonnetModel: 'deepseek-v4-pro',
    opusModel: 'deepseek-v4-pro',
  });
  const [projectConfig, setProjectConfig] = useState({
    projectName: 'my-project',
    workDir: '',
  });
  const [wechatData, setWechatData] = useState(null);
  const [serviceData, setServiceData] = useState(null);

  const goNext = useCallback(() => {
    setCurrentStep(prev => Math.min(prev + 1, STEPS.length - 1));
  }, []);

  const goPrev = useCallback(() => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
  }, []);

  const goTo = useCallback((stepId) => {
    const idx = STEPS.findIndex(s => s.id === stepId);
    if (idx >= 0) setCurrentStep(idx);
  }, []);

  // 键盘快捷键：Ctrl+← → 切换步骤
  useEffect(() => {
    const handler = (e) => {
      if (e.ctrlKey && e.key === 'ArrowRight') { e.preventDefault(); goNext(); }
      if (e.ctrlKey && e.key === 'ArrowLeft') { e.preventDefault(); goPrev(); }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [goNext, goPrev]);

  const renderStep = () => {
    switch (STEPS[currentStep].id) {
      case 'env':
        return (
          <StepEnvCheck
            envData={envData}
            setEnvData={setEnvData}
            onNext={goNext}
          />
        );
      case 'model':
        return (
          <StepModelConfig
            config={modelConfig}
            setConfig={setModelConfig}
            onNext={goNext}
            onPrev={goPrev}
          />
        );
      case 'project':
        return (
          <StepProjectConfig
            config={projectConfig}
            setConfig={setProjectConfig}
            onNext={goNext}
            onPrev={goPrev}
          />
        );
      case 'wechat':
        return (
          <StepWechatBind
            projectName={projectConfig.projectName}
            data={wechatData}
            setData={setWechatData}
            onNext={goNext}
            onPrev={goPrev}
          />
        );
      case 'service':
        return (
          <StepServiceStart
            data={serviceData}
            setData={setServiceData}
            onNext={goNext}
            onPrev={goPrev}
          />
        );
      case 'finish':
        return (
          <StepFinish
            envData={envData}
            modelConfig={modelConfig}
            projectConfig={projectConfig}
            serviceData={serviceData}
            onRestart={() => setCurrentStep(0)}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Wizard
      steps={STEPS}
      currentStep={currentStep}
      onStepClick={goTo}
    >
      {renderStep()}
    </Wizard>
  );
}
